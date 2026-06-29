import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.module';
import { QueueService } from '../queue/queue.service';
import {
  ENVIRONMENTS,
  type Environment,
  type DeploymentDTO,
  type DeploymentJobPayload,
  type CloudProvider,
} from '@funcforge/shared';

@Injectable()
export class DeploymentsService {
  private readonly logger = new Logger('Deployments');

  constructor(private prisma: PrismaService, private queue: QueueService) {}

  async trigger(
    orgId: string,
    functionId: string,
    dto: { versionId: string; environment: Environment; rollbackOnError?: boolean },
  ): Promise<{ deploymentId: string; status: string; estimatedTimeSeconds: number }> {
    if (!ENVIRONMENTS.includes(dto.environment)) throw new BadRequestException('Invalid environment');

    const fn = await this.prisma.function.findFirst({
      where: { id: functionId, orgId },
      include: { versions: true },
    });
    if (!fn) throw new NotFoundException('Function not found');

    const version = fn.versions.find((v) => v.id === dto.versionId);
    if (!version) throw new NotFoundException('Version not found');

    const deployment = await this.prisma.deployment.create({
      data: {
        functionId,
        versionId: dto.versionId,
        environment: dto.environment,
        status: 'queued',
        rollbackOnError: dto.rollbackOnError ?? false,
      },
    });

    const payload: DeploymentJobPayload = {
      deploymentId: deployment.id,
      functionId,
      versionId: dto.versionId,
      provider: fn.cloudTarget as CloudProvider,
      environment: dto.environment,
      rollbackOnError: dto.rollbackOnError ?? false,
    };

    try {
      await this.queue.enqueueDeployment(payload);
    } catch (err) {
      this.logger.warn(`Queue unavailable, marking deployment ${deployment.id} as failed: ${(err as Error).message}`);
      await this.prisma.deployment.update({
        where: { id: deployment.id },
        data: { status: 'failed', errorMessage: 'Queue service unavailable', completedAt: new Date() },
      });
      throw err;
    }

    return {
      deploymentId: deployment.id,
      status: 'queued',
      estimatedTimeSeconds: 45,
    };
  }

  async list(orgId: string, functionId: string): Promise<DeploymentDTO[]> {
    const fn = await this.prisma.function.findFirst({ where: { id: functionId, orgId } });
    if (!fn) throw new NotFoundException('Function not found');
    const deps = await this.prisma.deployment.findMany({
      where: { functionId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return deps.map((d) => this.toDTO(d));
  }

  async get(orgId: string, functionId: string, deploymentId: string): Promise<DeploymentDTO> {
    const fn = await this.prisma.function.findFirst({ where: { id: functionId, orgId } });
    if (!fn) throw new NotFoundException('Function not found');
    const d = await this.prisma.deployment.findFirst({ where: { id: deploymentId, functionId } });
    if (!d) throw new NotFoundException('Deployment not found');
    return this.toDTO(d);
  }

  async rollback(orgId: string, functionId: string): Promise<DeploymentDTO> {
    const fn = await this.prisma.function.findFirst({
      where: { id: functionId, orgId },
      include: { versions: { orderBy: { createdAt: 'desc' } } },
    });
    if (!fn) throw new NotFoundException('Function not found');
    if (fn.versions.length < 2) throw new BadRequestException('No previous version to roll back to');

    const current = fn.versions.find((v) => v.id === fn.currentVersionId) || fn.versions[0];
    const previous = fn.versions.find((v) => v.id !== current.id) || fn.versions[1];

    const deployment = await this.prisma.deployment.create({
      data: {
        functionId,
        versionId: previous.id,
        environment: 'production',
        status: 'rolled_back',
        completedAt: new Date(),
      },
    });

    await this.prisma.functionVersion.updateMany({
      where: { functionId, status: 'active' },
      data: { status: 'inactive' },
    });
    await this.prisma.functionVersion.update({
      where: { id: previous.id },
      data: { status: 'active' },
    });
    await this.prisma.function.update({
      where: { id: functionId },
      data: { currentVersionId: previous.id },
    });

    this.logger.log(`Rolled back function ${fn.name} from ${current.versionTag} to ${previous.versionTag}`);
    return this.toDTO(deployment);
  }

  async markStatus(
    deploymentId: string,
    status: string,
    extra: { cloudDeploymentId?: string; errorMessage?: string } = {},
  ): Promise<void> {
    await this.prisma.deployment.update({
      where: { id: deploymentId },
      data: {
        status,
        cloudDeploymentId: extra.cloudDeploymentId,
        errorMessage: extra.errorMessage,
        completedAt: ['succeeded', 'failed', 'rolled_back'].includes(status) ? new Date() : null,
      },
    });
  }

  private toDTO(d: any): DeploymentDTO {
    return {
      id: d.id,
      functionId: d.functionId,
      versionId: d.versionId,
      environment: d.environment as Environment,
      status: d.status,
      cloudDeploymentId: d.cloudDeploymentId,
      errorMessage: d.errorMessage,
      rollbackOnError: d.rollbackOnError,
      createdAt: d.createdAt.toISOString(),
      completedAt: d.completedAt ? d.completedAt.toISOString() : null,
    };
  }
}