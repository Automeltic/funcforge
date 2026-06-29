import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.module';
import { slugify } from '../common/slugify';

@Injectable()
export class ProjectsService {
  constructor(private prisma: PrismaService) {}

  async list(orgId: string) {
    return this.prisma.project.findMany({
      where: { orgId },
      include: { _count: { select: { functions: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(orgId: string, name: string) {
    return this.prisma.project.create({ data: { orgId, name } });
  }

  async get(orgId: string, id: string) {
    const p = await this.prisma.project.findFirst({ where: { id, orgId } });
    if (!p) throw new NotFoundException('Project not found');
    return p;
  }

  async rename(orgId: string, id: string, name: string) {
    await this.get(orgId, id);
    return this.prisma.project.update({ where: { id }, data: { name } });
  }

  async remove(orgId: string, id: string) {
    await this.get(orgId, id);
    await this.prisma.project.delete({ where: { id } });
    return { id };
  }

  slug(name: string) {
    return slugify(name);
  }
}