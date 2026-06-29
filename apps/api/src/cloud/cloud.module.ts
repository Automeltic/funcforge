import { Module, Global } from '@nestjs/common';
import { AwsAdapter } from './aws.adapter';
import { AzureAdapter } from './azure.adapter';
import { GcpAdapter } from './gcp.adapter';
import { CloudRegistry } from './cloud.registry';

@Global()
@Module({
  providers: [AwsAdapter, AzureAdapter, GcpAdapter, CloudRegistry],
  exports: [CloudRegistry, AwsAdapter, AzureAdapter, GcpAdapter],
})
export class CloudModule {}