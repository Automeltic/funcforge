import { Injectable } from '@nestjs/common';
import { BaseAdapter, type DeployResult, type InvokeResult, type ProviderMetrics } from './base.adapter';

@Injectable()
export class AwsAdapter extends BaseAdapter {
  provider = 'aws' as const;

  async deploy(params: {
    functionName: string;
    code: string;
    versionTag: string;
    config: import('@funcforge/shared').FunctionConfig;
    credentials: Record<string, unknown>;
  }): Promise<DeployResult> {
    this.validateCredentials(params.credentials, ['accessKeyId', 'secretAccessKey', 'region']);
    this.logger.log(`Deploying ${params.functionName}@${params.versionTag} to AWS Lambda`);
    await this.wait(800);
    const id = `aws-lambda-${params.functionName}-${params.versionTag}-${Date.now()}`;
    return { cloudDeploymentId: id, status: 'succeeded', estimatedDurationMs: 800 };
  }

  async invoke(params: {
    functionName: string;
    payload: unknown;
    credentials: Record<string, unknown>;
  }): Promise<InvokeResult> {
    this.validateCredentials(params.credentials, ['accessKeyId', 'secretAccessKey', 'region']);
    await this.wait(50 + Math.random() * 80);
    const coldStart = Math.random() < 0.2;
    return {
      statusCode: 200,
      body: JSON.stringify({ provider: 'aws', echoed: params.payload, coldStart }),
      durationMs: 50 + Math.floor(Math.random() * 100),
      coldStart,
    };
  }

  async fetchMetrics(params: {
    functionName: string;
    credentials: Record<string, unknown>;
    windowMinutes: number;
  }): Promise<ProviderMetrics> {
    this.validateCredentials(params.credentials, ['accessKeyId', 'secretAccessKey', 'region']);
    const invocations = Math.floor(Math.random() * 200) + 10;
    const errors = Math.floor(invocations * Math.random() * 0.05);
    const coldStarts = Math.floor(invocations * Math.random() * 0.2);
    return {
      invocations,
      errors,
      coldStarts,
      avgDurationMs: 80 + Math.random() * 120,
      estimatedCostUsd: invocations * 0.000000208,
    };
  }
}