import { Injectable } from '@nestjs/common';
import { BaseAdapter, type DeployResult, type InvokeResult, type ProviderMetrics } from './base.adapter';

@Injectable()
export class AzureAdapter extends BaseAdapter {
  provider = 'azure' as const;

  async deploy(params: {
    functionName: string;
    code: string;
    versionTag: string;
    credentials: Record<string, unknown>;
  }): Promise<DeployResult> {
    this.validateCredentials(params.credentials, ['tenantId', 'clientId', 'clientSecret', 'subscriptionId']);
    this.logger.log(`Deploying ${params.functionName}@${params.versionTag} to Azure Functions`);
    await this.wait(1000);
    const id = `azure-func-${params.functionName}-${params.versionTag}-${Date.now()}`;
    return { cloudDeploymentId: id, status: 'succeeded', estimatedDurationMs: 1000 };
  }

  async invoke(params: {
    functionName: string;
    payload: unknown;
    credentials: Record<string, unknown>;
  }): Promise<InvokeResult> {
    this.validateCredentials(params.credentials, ['tenantId', 'clientId', 'clientSecret', 'subscriptionId']);
    await this.wait(60 + Math.random() * 90);
    return {
      statusCode: 200,
      body: JSON.stringify({ provider: 'azure', echoed: params.payload }),
      durationMs: 60 + Math.floor(Math.random() * 110),
      coldStart: Math.random() < 0.25,
    };
  }

  async fetchMetrics(params: {
    functionName: string;
    credentials: Record<string, unknown>;
    windowMinutes: number;
  }): Promise<ProviderMetrics> {
    this.validateCredentials(params.credentials, ['tenantId', 'clientId', 'clientSecret', 'subscriptionId']);
    const invocations = Math.floor(Math.random() * 180) + 8;
    return {
      invocations,
      errors: Math.floor(invocations * Math.random() * 0.04),
      coldStarts: Math.floor(invocations * Math.random() * 0.25),
      avgDurationMs: 100 + Math.random() * 130,
      estimatedCostUsd: invocations * 0.000016,
    };
  }
}