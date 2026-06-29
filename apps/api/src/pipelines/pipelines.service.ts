import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.module';
import type { PipelineDTO, PipelineGraph } from '@funcforge/shared';

@Injectable()
export class PipelinesService {
  constructor(private prisma: PrismaService) {}

  async list(orgId: string): Promise<PipelineDTO[]> {
    const ps = await this.prisma.pipeline.findMany({ where: { orgId }, orderBy: { createdAt: 'desc' } });
    return ps.map((p) => this.toDTO(p));
  }

  async create(orgId: string, dto: { name: string; graph: PipelineGraph }): Promise<PipelineDTO> {
    const p = await this.prisma.pipeline.create({
      data: { orgId, name: dto.name, graph: JSON.stringify(dto.graph) },
    });
    return this.toDTO(p);
  }

  async get(orgId: string, id: string): Promise<PipelineDTO> {
    const p = await this.prisma.pipeline.findFirst({ where: { id, orgId } });
    if (!p) throw new NotFoundException('Pipeline not found');
    return this.toDTO(p);
  }

  async update(
    orgId: string,
    id: string,
    dto: { name?: string; graph?: PipelineGraph },
  ): Promise<PipelineDTO> {
    const p = await this.prisma.pipeline.findFirst({ where: { id, orgId } });
    if (!p) throw new NotFoundException('Pipeline not found');
    const updated = await this.prisma.pipeline.update({
      where: { id },
      data: {
        name: dto.name,
        graph: dto.graph ? JSON.stringify(dto.graph) : undefined,
      },
    });
    return this.toDTO(updated);
  }

  async remove(orgId: string, id: string): Promise<{ id: string }> {
    const p = await this.prisma.pipeline.findFirst({ where: { id, orgId } });
    if (!p) throw new NotFoundException('Pipeline not found');
    await this.prisma.pipeline.delete({ where: { id } });
    return { id };
  }

  private toDTO(p: any): PipelineDTO {
    return {
      id: p.id,
      orgId: p.orgId,
      name: p.name,
      graph: JSON.parse(p.graph),
      createdAt: p.createdAt.toISOString(),
    };
  }
}