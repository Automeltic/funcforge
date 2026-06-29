import { execSync } from 'child_process';
import { PrismaClient } from '@prisma/client';

let prisma: PrismaClient;
let initialized = false;

export async function ensureTestDb(): Promise<PrismaClient> {
  if (!initialized) {
    const url = process.env.DATABASE_URL || 'file:./test.db';
    // Remove existing test db file for a clean slate
    if (url.startsWith('file:')) {
      const path = url.replace('file:./', '');
      try {
        require('fs').unlinkSync(require('path').join(process.cwd(), path));
      } catch {
        // ignore
      }
    }
    execSync('npx prisma db push --skip-generate --accept-data-loss', {
      stdio: 'ignore',
      env: { ...process.env, DATABASE_URL: url },
    });
    initialized = true;
  }
  prisma = new PrismaClient();
  await prisma.$connect();
  return prisma;
}

export async function resetDb(prisma: PrismaClient): Promise<void> {
  await prisma.metricPoint.deleteMany();
  await prisma.deployment.deleteMany();
  await prisma.functionVersion.deleteMany();
  await prisma.function.deleteMany();
  await prisma.project.deleteMany();
  await prisma.cloudCredential.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();
}

export async function closeDb(prisma: PrismaClient): Promise<void> {
  await prisma.$disconnect();
}