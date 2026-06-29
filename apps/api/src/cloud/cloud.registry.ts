import { Injectable, NotFoundException } from '@nestjs/common';
import type { CloudProvider } from '@funcforge/shared';
import { AwsAdapter } from './aws.adapter';
import { AzureAdapter } from './azure.adapter';
import { GcpAdapter } from './gcp.adapter';
import type { CloudAdapter } from './base.adapter';

@Injectable()
export class CloudRegistry {
  constructor(
    private aws: AwsAdapter,
    private azure: AzureAdapter,
    private gcp: GcpAdapter,
  ) {}

  get(provider: CloudProvider): CloudAdapter {
    switch (provider) {
      case 'aws':
        return this.aws;
      case 'azure':
        return this.azure;
      case 'gcp':
        return this.gcp;
      default:
        throw new NotFoundException(`Unsupported provider: ${provider}`);
    }
  }
}