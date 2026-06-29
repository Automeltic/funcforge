import { Injectable } from '@nestjs/common';
import {
  ENVIRONMENTS,
  type Environment,
  type FunctionConfig,
  type CloudProvider,
} from '@funcforge/shared';

type Template = {
  name: string;
  config: FunctionConfig;
  description: string;
};

const TEMPLATES: Record<Environment, Record<CloudProvider, Template>> = {
  dev: {
    aws: {
      name: 'AWS Dev',
      description: 'Low-memory, short timeout for development iteration',
      config: { memory: 128, timeout: 5, concurrency: 1, envVars: { NODE_ENV: 'development' } },
    },
    azure: {
      name: 'Azure Dev',
      description: 'Consumption plan defaults for development',
      config: { memory: 128, timeout: 5, concurrency: 1, envVars: { NODE_ENV: 'development' } },
    },
    gcp: {
      name: 'GCP Dev',
      description: 'Min instances off, low memory for dev',
      config: { memory: 128, timeout: 5, concurrency: 1, envVars: { NODE_ENV: 'development' } },
    },
  },
  staging: {
    aws: {
      name: 'AWS Staging',
      description: 'Balanced resources for staging validation',
      config: { memory: 512, timeout: 15, concurrency: 10, envVars: { NODE_ENV: 'staging' } },
    },
    azure: {
      name: 'Azure Staging',
      description: 'Balanced resources for staging validation',
      config: { memory: 512, timeout: 15, concurrency: 10, envVars: { NODE_ENV: 'staging' } },
    },
    gcp: {
      name: 'GCP Staging',
      description: 'Balanced resources for staging validation',
      config: { memory: 512, timeout: 15, concurrency: 10, envVars: { NODE_ENV: 'staging' } },
    },
  },
  production: {
    aws: {
      name: 'AWS Production',
      description: 'High memory, longer timeout, provisioned concurrency',
      config: { memory: 1024, timeout: 30, concurrency: 100, envVars: { NODE_ENV: 'production' } },
    },
    azure: {
      name: 'Azure Production',
      description: 'Premium plan, high memory and timeout',
      config: { memory: 1024, timeout: 30, concurrency: 100, envVars: { NODE_ENV: 'production' } },
    },
    gcp: {
      name: 'GCP Production',
      description: 'Min instances enabled, high concurrency',
      config: { memory: 1024, timeout: 30, concurrency: 100, envVars: { NODE_ENV: 'production' } },
    },
  },
};

@Injectable()
export class EnvTemplatesService {
  list() {
    return ENVIRONMENTS.map((env) => ({
      environment: env,
      providers: Object.entries(TEMPLATES[env]).map(([provider, t]) => ({
        provider,
        name: t.name,
        description: t.description,
        config: t.config,
      })),
    }));
  }

  get(environment: Environment, provider: CloudProvider): FunctionConfig {
    return TEMPLATES[environment][provider].config;
  }
}