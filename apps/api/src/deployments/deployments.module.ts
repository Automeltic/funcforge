import { Module } from '@nestjs/common';
import { DeploymentsController } from './deployments.controller';
import { DeploymentsService } from './deployments.service';
import { CloudModule } from '../cloud/cloud.module';
import { CredentialsModule } from '../credentials/credentials.module';
import { QueueModule } from '../queue/queue.module';

@Module({
  imports: [CloudModule, CredentialsModule, QueueModule],
  controllers: [DeploymentsController],
  providers: [DeploymentsService],
  exports: [DeploymentsService],
})
export class DeploymentsModule {}