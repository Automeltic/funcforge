import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.module';

@Injectable()
export class OrgsService {
  constructor(private prisma: PrismaService) {}

  async getMyOrg(orgId: string) {
    const org = await this.prisma.organization.findUnique({ where: { id: orgId } });
    if (!org) throw new NotFoundException('Organization not found');
    return org;
  }

  async updateOrg(orgId: string, dto: { name?: string }) {
    return this.prisma.organization.update({
      where: { id: orgId },
      data: { name: dto.name },
    });
  }
}