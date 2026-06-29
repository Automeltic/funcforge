import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.module';
import { CryptoService } from '../crypto/crypto.service';
import { CLOUD_PROVIDERS, type CloudProvider } from '@funcforge/shared';

@Injectable()
export class CredentialsService {
  constructor(private prisma: PrismaService, private crypto: CryptoService) {}

  async list(orgId: string) {
    const creds = await this.prisma.cloudCredential.findMany({ where: { orgId } });
    return creds.map((c) => ({ id: c.id, orgId: c.orgId, provider: c.provider, createdAt: c.createdAt }));
  }

  async upsert(orgId: string, provider: CloudProvider, payload: Record<string, unknown>) {
    if (!CLOUD_PROVIDERS.includes(provider)) throw new ConflictException('Invalid provider');
    const encrypted = this.crypto.encrypt(JSON.stringify(payload));
    const existing = await this.prisma.cloudCredential.findUnique({
      where: { orgId_provider: { orgId, provider } },
    });
    if (existing) {
      return this.prisma.cloudCredential.update({
        where: { id: existing.id },
        data: { encryptedPayload: encrypted },
      });
    }
    return this.prisma.cloudCredential.create({
      data: { orgId, provider, encryptedPayload: encrypted },
    });
  }

  async getDecrypted(orgId: string, provider: CloudProvider): Promise<Record<string, unknown>> {
    const cred = await this.prisma.cloudCredential.findUnique({
      where: { orgId_provider: { orgId, provider } },
    });
    if (!cred) throw new NotFoundException(`No ${provider} credential configured`);
    return JSON.parse(this.crypto.decrypt(cred.encryptedPayload));
  }

  async remove(orgId: string, id: string) {
    const cred = await this.prisma.cloudCredential.findFirst({ where: { id, orgId } });
    if (!cred) throw new NotFoundException('Credential not found');
    await this.prisma.cloudCredential.delete({ where: { id } });
    return { id };
  }
}