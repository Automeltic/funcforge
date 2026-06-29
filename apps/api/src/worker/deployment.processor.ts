import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import type { DeploymentJobPayload } from '@funcforge/shared';
import { CloudRegistry } from '../cloud/cloud.registry';
import { CredentialsService } from '../credentials/credentials.service';
import { DeploymentsService } from '../deployments/deployments.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { PrismaService } from '../prisma/prisma.module';
import { EnvTemplatesService } from '../env-templates/env-templates.service';
import { DEPLOYMENT_QUEUE } from '../queue/queue.service';
import { FunctionConfig } from '@funcforge/shared';

@Injectable()
export class DeploymentProcessor implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('DeploymentProcessor');
  private worker?: Worker<DeploymentJobPayload>;
  private connection?: IORedis;

  constructor(
    private registry: CloudRegistry,
    private creds: CredentialsService,
    private deployments: DeploymentsService,
    private realtime: RealtimeGateway,
    private prisma: PrismaService,
    private templates: EnvTemplatesService,
  ) {}

  async onModuleInit() {
    const url = process.env.REDIS_URL || 'redis://localhost:6379';
    this.connection = new IORedis(url, { maxRetriesPerRequest: null });
    const concurrency = Number(process.env.WORKER_CONCURRENCY || '4');

    this.worker = new Worker(
      DEPLOYMENT_QUEUE,
      async (job: Job<DeploymentJobPayload>) => this.process(job),
      { connection: this.connection as any, concurrency },
    );

    this.worker.on('completed', (job) => this.logger.log(`Job ${job.id} completed`));
    this.worker.on('failed', (job, err) => this.logger.error(`Job ${job?.id} failed: ${err.message}`));

    this.logger.log(`Deployment worker started (concurrency=${concurrency})`);
  }

  async onModuleDestroy() {
    await this.worker?.close();
    this.connection?.disconnect();
  }

  async process(job: Job<DeploymentJobPayload>): Promise<void> {
    const { deploymentId, functionId, versionId, provider, environment, rollbackOnError } = job.data;
    this.logger.log(`Processing deployment ${deploymentId} for function ${functionId}`);

    let orgId = '';
    try {
      await this.deployments.markStatus(deploymentId, 'packaging');

      const fn = await this.prisma.function.findUnique({ where: { id: functionId } });
      if (!fn) throw new Error(`Function ${functionId} not found`);
      orgId = fn.orgId;
      const version = await this.prisma.functionVersion.findUnique({ where: { id: versionId } });
      if (!version) throw new Error(`Version ${versionId} not found`);

      let config: FunctionConfig = JSON.parse(version.config);
      // Merge environment template defaults
      try {
        const template = this.templates.get(environment as any, provider);
        config = { ...template, ...config, envVars: { ...template.envVars, ...config.envVars } };
      } catch {
        // ignore template errors
      }

      await this.deployments.markStatus(deploymentId, 'deploying');
      this.realtime.emitDeployment({ deploymentId, status: 'deploying', functionId });

      const credentials = await this.creds.getDecrypted(fn.orgId, provider);
      const adapter = this.registry.get(provider);
      const result = await adapter.deploy({
        functionName: fn.name,
        runtime: fn.runtime,
        code: version.code,
        config,
        environment: environment as any,
        credentials,
        versionTag: version.versionTag,
      });

      if (result.status === 'succeeded') {
        await this.deployments.markStatus(deploymentId, 'succeeded', {
          cloudDeploymentId: result.cloudDeploymentId,
        });
        this.realtime.emitDeployment({ deploymentId, status: 'succeeded', functionId });
        this.logger.log(`Deployment ${deploymentId} succeeded`);
      } else {
        throw new Error(result.errorMessage || 'Deployment failed');
      }
    } catch (err) {
      const errorMessage = (err as Error).message;
      this.logger.error(`Deployment ${deploymentId} failed: ${errorMessage}`);
      await this.deployments.markStatus(deploymentId, 'failed', { errorMessage });
      this.realtime.emitDeployment({ deploymentId, status: 'failed', functionId });

      if (rollbackOnError) {
        try {
          await this.deployments.rollback(orgId, functionId);
          this.logger.log(`Auto-rollback executed for ${deploymentId}`);
        } catch (rollbackErr) {
          this.logger.error(`Auto-rollback failed: ${(rollbackErr as Error).message}`);
        }
      }
    }
  }
}