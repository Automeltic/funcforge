import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.module';
import type { MetricsResponse, MetricsPoint, CostSummary, ColdStartInsight, CloudProvider } from '@funcforge/shared';

@Injectable()
export class MetricsService {
  constructor(private prisma: PrismaService) {}

  async getMetrics(
    orgId: string,
    functionId: string,
    windowHours = 24,
  ): Promise<MetricsResponse> {
    const fn = await this.prisma.function.findFirst({ where: { id: functionId, orgId } });
    if (!fn) throw new NotFoundException('Function not found');

    const start = new Date(Date.now() - windowHours * 3600 * 1000);
    const points = await this.prisma.metricPoint.findMany({
      where: { functionId, timestamp: { gte: start } },
      orderBy: { timestamp: 'asc' },
    });

    const invocations: MetricsPoint[] = [];
    const errors: MetricsPoint[] = [];
    const coldStarts: MetricsPoint[] = [];
    const durations: MetricsPoint[] = [];

    for (const p of points) {
      const ts = p.timestamp.toISOString();
      invocations.push({ timestamp: ts, value: p.invocations });
      errors.push({ timestamp: ts, value: p.errors });
      coldStarts.push({ timestamp: ts, value: p.coldStarts });
      durations.push({ timestamp: ts, value: p.durationMs });
    }

    return {
      functionId,
      window: `${windowHours}h`,
      data: { invocations, errors, coldStarts, durations },
    };
  }

  async recordPoint(params: {
    orgId: string;
    functionId: string;
    invocations: number;
    errors: number;
    coldStarts: number;
    durationMs: number;
    costUsd: number;
  }): Promise<void> {
    await this.prisma.metricPoint.create({
      data: {
        orgId: params.orgId,
        functionId: params.functionId,
        timestamp: new Date(),
        invocations: params.invocations,
        errors: params.errors,
        coldStarts: params.coldStarts,
        durationMs: params.durationMs,
        costUsd: params.costUsd,
      },
    });
  }

  async costSummary(orgId: string): Promise<CostSummary[]> {
    const fns = await this.prisma.function.findMany({ where: { orgId } });
    const out: CostSummary[] = [];
    for (const fn of fns) {
      const agg = await this.prisma.metricPoint.aggregate({
        where: { functionId: fn.id },
        _sum: { invocations: true, costUsd: true },
      });
      out.push({
        functionId: fn.id,
        totalInvocations: agg._sum.invocations || 0,
        estimatedCostUsd: Number(agg._sum.costUsd?.toFixed(6) || 0),
        byProvider: { aws: 0, azure: 0, gcp: 0, [fn.cloudTarget]: Number(agg._sum.costUsd?.toFixed(6) || 0) } as Record<
          CloudProvider,
          number
        >,
      });
    }
    return out;
  }

  async coldStartInsights(orgId: string): Promise<ColdStartInsight[]> {
    const fns = await this.prisma.function.findMany({ where: { orgId } });
    const out: ColdStartInsight[] = [];
    for (const fn of fns) {
      const agg = await this.prisma.metricPoint.aggregate({
        where: { functionId: fn.id },
        _sum: { invocations: true, coldStarts: true },
      });
      const invocations = agg._sum.invocations || 0;
      const coldStarts = agg._sum.coldStarts || 0;
      const rate = invocations > 0 ? coldStarts / invocations : 0;
      out.push({
        functionId: fn.id,
        totalInvocations: invocations,
        coldStarts,
        coldStartRate: Number(rate.toFixed(4)),
        recommendation: this.recommendation(rate, fn.cloudTarget),
      });
    }
    return out;
  }

  private recommendation(rate: number, provider: string): string {
    if (rate === 0) return 'No cold starts detected. Current configuration is optimal.';
    if (rate < 0.1) return 'Cold start rate is low. No action needed.';
    if (rate < 0.25) {
      if (provider === 'aws') return 'Consider enabling provisioned concurrency to reduce cold starts.';
      if (provider === 'gcp') return 'Consider setting minInstances to 1 to keep functions warm.';
      return 'Consider upgrading to a Premium plan with pre-warmed instances.';
    }
    return 'High cold start rate. Increase memory allocation (which also increases CPU) and consider keeping functions warm.';
  }
}