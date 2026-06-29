import { Module } from '@nestjs/common';
import { FunctionsController } from './functions.controller';
import { FunctionsService } from './functions.service';
import { CredentialsModule } from '../credentials/credentials.module';
import { CloudModule } from '../cloud/cloud.module';
import { EnvTemplatesModule } from '../env-templates/env-templates.module';
import { DeploymentsModule } from '../deployments/deployments.module';

@Module({
  imports: [CredentialsModule, CloudModule, EnvTemplatesModule, DeploymentsModule],
  controllers: [FunctionsController],
  providers: [FunctionsService],
  exports: [FunctionsService],
})
export class FunctionsModule {}