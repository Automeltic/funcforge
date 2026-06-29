import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.module';
import { CloudRegistry } from '../cloud/cloud.registry';
import { CredentialsService } from '../credentials/credentials.service';
import { MetricsService } from './metrics.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import type { CloudProvider } from '@funcforge/shared';

@Injectable()
export class MetricsAggregatorService {
  private readonly logger = new Logger('MetricsAggregator');
  private running = false;

  constructor(
    private prisma: PrismaService,
    private registry: CloudRegistry,
    private creds: CredentialsService,
    private metrics: MetricsService,
    private realtime: RealtimeGateway,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async pollAll() {
    if (this.running) return;
    this.running = true;
    try {
      const fns = await this.prisma.function.findMany();
      for (const fn of fns) {
        try {
          await this.pollOne(fn.id, fn.orgId, fn.name, fn.cloudTarget as CloudProvider);
        } catch (err) {
          this.logger.warn(`Failed to poll metrics for ${fn.name}: ${(err as Error).message}`);
        }
      }
    } finally {
      this.running = false;
    }
  }

  async pollOne(
    functionId: string,
    orgId: string,
    name: string,
    provider: CloudProvider,
  ): Promise<void> {
    let credentials: Record<string, unknown>;
    try {
      credentials = await this.creds.getDecrypted(orgId, provider);
    } catch {
      return; // No credentials configured, skip
    }
    const adapter = this.registry.get(provider);
    const m = await adapter.fetchMetrics({
      functionName: name,
      credentials,
      windowMinutes: 1,
    });

    await this.metrics.recordPoint({
      orgId,
      functionId,
      invocations: m.invocations,
      errors: m.errors,
      coldStarts: m.coldStarts,
      durationMs: m.avgDurationMs,
      costUsd: m.estimatedCostUsd,
    });

    this.realtime.emitMetric({
      functionId,
      timestamp: new Date().toISOString(),
      invocations: m.invocations,
      errors: m.errors,
      coldStarts: m.coldStarts,
      avgDurationMs: m.avgDurationMs,
      estimatedCostUsd: m.estimatedCostUsd,
    });
  }
}