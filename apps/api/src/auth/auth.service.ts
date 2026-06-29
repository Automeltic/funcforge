import { Injectable, ConflictException, UnauthorizedException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.module';
import type { JwtPayload } from './jwt-auth.guard';
import { slugify } from '../common/slugify';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  async signup(dto: { email: string; password: string; orgName: string }) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already registered');

    const org = await this.prisma.organization.create({
      data: {
        name: dto.orgName,
        slug: slugify(dto.orgName),
        users: {
          create: {
            email: dto.email,
            passwordHash: await bcrypt.hash(dto.password, 10),
            role: 'owner',
          },
        },
      },
      include: { users: true },
    });

    const user = org.users[0];
    return this.issueToken(user.id, user.email, org.id, user.role);
  }

  async login(dto: { email: string; password: string }) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: { organization: true },
    });
    if (!user) throw new UnauthorizedException('Invalid credentials');
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');
    return this.issueToken(user.id, user.email, user.orgId, user.role);
  }

  private issueToken(userId: string, email: string, orgId: string, role: string) {
    const payload: JwtPayload = { sub: userId, email, orgId, role };
    const accessToken = this.jwt.sign(payload);
    return { accessToken, user: { id: userId, email, orgId, role } };
  }

  async me(orgId: string, userId: string) {
    const user = await this.prisma.user.findFirst({ where: { id: userId, orgId } });
    if (!user) throw new NotFoundException('User not found');
    const org = await this.prisma.organization.findUnique({ where: { id: orgId } });
    return { id: user.id, email: user.email, role: user.role, organization: org };
  }
}