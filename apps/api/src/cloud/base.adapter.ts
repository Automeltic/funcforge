import { Injectable, Logger } from '@nestjs/common';
import type { CloudProvider, FunctionConfig, Environment } from '@funcforge/shared';

export interface DeployResult {
  cloudDeploymentId: string;
  status: 'succeeded' | 'failed';
  errorMessage?: string;
  estimatedDurationMs: number;
}

export interface InvokeResult {
  statusCode: number;
  body: string;
  durationMs: number;
  coldStart: boolean;
}

export interface ProviderMetrics {
  invocations: number;
  errors: number;
  coldStarts: number;
  avgDurationMs: number;
  estimatedCostUsd: number;
}

export interface CloudAdapter {
  provider: CloudProvider;
  deploy(params: {
    functionName: string;
    runtime: string;
    code: string;
    config: FunctionConfig;
    environment: Environment;
    credentials: Record<string, unknown>;
    versionTag: string;
  }): Promise<DeployResult>;
  invoke(params: {
    functionName: string;
    payload: unknown;
    credentials: Record<string, unknown>;
  }): Promise<InvokeResult>;
  fetchMetrics(params: {
    functionName: string;
    credentials: Record<string, unknown>;
    windowMinutes: number;
  }): Promise<ProviderMetrics>;
}

@Injectable()
export abstract class BaseAdapter implements CloudAdapter {
  abstract provider: CloudProvider;
  protected logger = new Logger(`Cloud:${this.constructor.name}`);

  protected wait(ms: number): Promise<void> {
    return new Promise((r) => setTimeout(r, ms));
  }

  protected validateCredentials(credentials: Record<string, unknown>, required: string[]) {
    for (const key of required) {
      if (!(key in credentials)) {
        throw new Error(`Missing required credential field: ${key} for provider ${this.provider}`);
      }
    }
  }

  abstract deploy(params: {
    functionName: string;
    runtime: string;
    code: string;
    config: FunctionConfig;
    environment: Environment;
    credentials: Record<string, unknown>;
    versionTag: string;
  }): Promise<DeployResult>;

  abstract invoke(params: {
    functionName: string;
    payload: unknown;
    credentials: Record<string, unknown>;
  }): Promise<InvokeResult>;

  abstract fetchMetrics(params: {
    functionName: string;
    credentials: Record<string, unknown>;
    windowMinutes: number;
  }): Promise<ProviderMetrics>;
}