import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.module';
import {
  RUNTIMES,
  CLOUD_PROVIDERS,
  type CloudProvider,
  type Runtime,
  type FunctionConfig,
  type FunctionDTO,
  type FunctionVersionDTO,
} from '@funcforge/shared';
import { CloudRegistry } from '../cloud/cloud.registry';
import { CredentialsService } from '../credentials/credentials.service';

@Injectable()
export class FunctionsService {
  constructor(
    private prisma: PrismaService,
    private registry: CloudRegistry,
    private creds: CredentialsService,
  ) {}

  async list(orgId: string): Promise<FunctionDTO[]> {
    const fns = await this.prisma.function.findMany({
      where: { orgId },
      orderBy: { createdAt: 'desc' },
    });
    return fns.map((f) => this.toFunctionDTO(f));
  }

  async create(
    orgId: string,
    dto: { name: string; runtime: Runtime; cloudTarget: CloudProvider; projectId?: string },
  ): Promise<FunctionDTO> {
    if (!RUNTIMES.includes(dto.runtime)) throw new BadRequestException('Invalid runtime');
    if (!CLOUD_PROVIDERS.includes(dto.cloudTarget)) throw new BadRequestException('Invalid cloud target');
    const name = dto.name.trim();
    if (!name) throw new BadRequestException('Function name is required');
    const existing = await this.prisma.function.findFirst({ where: { orgId, name } });
    if (existing) throw new ConflictException('Function with that name already exists in this org');

    const fn = await this.prisma.function.create({
      data: {
        orgId,
        projectId: dto.projectId || null,
        name,
        runtime: dto.runtime,
        cloudTarget: dto.cloudTarget,
      },
    });
    return this.toFunctionDTO(fn);
  }

  async get(orgId: string, id: string): Promise<FunctionDTO & { versions: FunctionVersionDTO[] }> {
    const fn = await this.prisma.function.findFirst({
      where: { id, orgId },
      include: { versions: { orderBy: { createdAt: 'desc' } } },
    });
    if (!fn) throw new NotFoundException('Function not found');
    return {
      ...this.toFunctionDTO(fn),
      versions: fn.versions.map((v) => this.toVersionDTO(v)),
    };
  }

  async update(
    orgId: string,
    id: string,
    dto: { name?: string; cloudTarget?: CloudProvider; projectId?: string | null },
  ): Promise<FunctionDTO> {
    const fn = await this.prisma.function.findFirst({ where: { id, orgId } });
    if (!fn) throw new NotFoundException('Function not found');
    if (dto.cloudTarget && !CLOUD_PROVIDERS.includes(dto.cloudTarget)) {
      throw new BadRequestException('Invalid cloud target');
    }
    const updated = await this.prisma.function.update({
      where: { id },
      data: {
        name: dto.name?.trim() || undefined,
        cloudTarget: dto.cloudTarget || undefined,
        projectId: dto.projectId === undefined ? undefined : dto.projectId,
      },
    });
    return this.toFunctionDTO(updated);
  }

  async remove(orgId: string, id: string): Promise<{ id: string }> {
    const fn = await this.prisma.function.findFirst({ where: { id, orgId } });
    if (!fn) throw new NotFoundException('Function not found');
    await this.prisma.function.delete({ where: { id } });
    return { id };
  }

  async createVersion(
    orgId: string,
    functionId: string,
    dto: { code: string; config: FunctionConfig; versionTag?: string },
  ): Promise<FunctionVersionDTO> {
    const fn = await this.prisma.function.findFirst({ where: { id: functionId, orgId } });
    if (!fn) throw new NotFoundException('Function not found');

    const versionTag = dto.versionTag || (await this.nextVersionTag(functionId));
    const existing = await this.prisma.functionVersion.findUnique({
      where: { functionId_versionTag: { functionId, versionTag } },
    });
    if (existing) throw new ConflictException('Version tag already exists');

    // Deactivate previous active versions
    await this.prisma.functionVersion.updateMany({
      where: { functionId, status: 'active' },
      data: { status: 'inactive' },
    });

    const version = await this.prisma.functionVersion.create({
      data: {
        functionId,
        versionTag,
        code: dto.code,
        config: JSON.stringify(dto.config),
        status: 'active',
      },
    });

    await this.prisma.function.update({
      where: { id: functionId },
      data: { currentVersionId: version.id },
    });

    return this.toVersionDTO(version);
  }

  async listVersions(orgId: string, functionId: string): Promise<FunctionVersionDTO[]> {
    const fn = await this.prisma.function.findFirst({
      where: { id: functionId, orgId },
      include: { versions: { orderBy: { createdAt: 'desc' } } },
    });
    if (!fn) throw new NotFoundException('Function not found');
    return fn.versions.map((v) => this.toVersionDTO(v));
  }

  async getVersion(orgId: string, functionId: string, versionId: string): Promise<FunctionVersionDTO> {
    const v = await this.prisma.functionVersion.findFirst({
      where: { id: versionId, functionId },
    });
    if (!v) throw new NotFoundException('Version not found');
    void orgId;
    return this.toVersionDTO(v);
  }

  async invoke(
    orgId: string,
    functionId: string,
    payload: unknown,
  ): Promise<{ statusCode: number; body: string; durationMs: number; coldStart: boolean }> {
    const fn = await this.prisma.function.findFirst({ where: { id: functionId, orgId } });
    if (!fn) throw new NotFoundException('Function not found');
    if (!fn.currentVersionId) throw new BadRequestException('No active version to invoke');

    const credentials = await this.creds.getDecrypted(orgId, fn.cloudTarget as CloudProvider);
    const adapter = this.registry.get(fn.cloudTarget as CloudProvider);
    return adapter.invoke({ functionName: fn.name, payload, credentials });
  }

  private async nextVersionTag(functionId: string): Promise<string> {
    const count = await this.prisma.functionVersion.count({ where: { functionId } });
    const major = Math.floor(count / 10) + 1;
    const minor = count % 10;
    return `v${major}.${minor}.0`;
  }

  private toFunctionDTO(f: any): FunctionDTO {
    return {
      id: f.id,
      orgId: f.orgId,
      name: f.name,
      runtime: f.runtime as Runtime,
      cloudTarget: f.cloudTarget as CloudProvider,
      currentVersionId: f.currentVersionId,
      createdAt: f.createdAt.toISOString(),
    };
  }

  private toVersionDTO(v: any): FunctionVersionDTO {
    return {
      id: v.id,
      functionId: v.functionId,
      versionTag: v.versionTag,
      code: v.code,
      config: JSON.parse(v.config),
      status: v.status,
      createdAt: v.createdAt.toISOString(),
    };
  }
}