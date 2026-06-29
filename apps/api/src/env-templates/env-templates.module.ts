import { Module } from '@nestjs/common';
import { EnvTemplatesController } from './env-templates.controller';
import { EnvTemplatesService } from './env-templates.service';

@Module({
  controllers: [EnvTemplatesController],
  providers: [EnvTemplatesService],
})
export class EnvTemplatesModule {}