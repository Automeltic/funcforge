import { Injectable } from '@nestjs/common';
import { BaseAdapter, type DeployResult, type InvokeResult, type ProviderMetrics } from './base.adapter';

@Injectable()
export class GcpAdapter extends BaseAdapter {
  provider = 'gcp' as const;

  async deploy(params: {
    functionName: string;
    code: string;
    versionTag: string;
    credentials: Record<string, unknown>;
  }): Promise<DeployResult> {
    this.validateCredentials(params.credentials, ['projectId', 'serviceAccountJson']);
    this.logger.log(`Deploying ${params.functionName}@${params.versionTag} to Google Cloud Functions`);
    await this.wait(900);
    const id = `gcp-func-${params.functionName}-${params.versionTag}-${Date.now()}`;
    return { cloudDeploymentId: id, status: 'succeeded', estimatedDurationMs: 900 };
  }

  async invoke(params: {
    functionName: string;
    payload: unknown;
    credentials: Record<string, unknown>;
  }): Promise<InvokeResult> {
    this.validateCredentials(params.credentials, ['projectId', 'serviceAccountJson']);
    await this.wait(55 + Math.random() * 85);
    return {
      statusCode: 200,
      body: JSON.stringify({ provider: 'gcp', echoed: params.payload }),
      durationMs: 55 + Math.floor(Math.random() * 105),
      coldStart: Math.random() < 0.22,
    };
  }

  async fetchMetrics(params: {
    functionName: string;
    credentials: Record<string, unknown>;
    windowMinutes: number;
  }): Promise<ProviderMetrics> {
    this.validateCredentials(params.credentials, ['projectId', 'serviceAccountJson']);
    const invocations = Math.floor(Math.random() * 190) + 9;
    return {
      invocations,
      errors: Math.floor(invocations * Math.random() * 0.03),
      coldStarts: Math.floor(invocations * Math.random() * 0.22),
      avgDurationMs: 90 + Math.random() * 125,
      estimatedCostUsd: invocations * 0.0000004,
    };
  }
}