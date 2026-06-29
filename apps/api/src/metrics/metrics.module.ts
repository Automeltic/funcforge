import { Module } from '@nestjs/common';
import { MetricsController } from './metrics.controller';
import { MetricsService } from './metrics.service';
import { MetricsAggregatorService } from './metrics-aggregator.service';
import { CloudModule } from '../cloud/cloud.module';
import { CredentialsModule } from '../credentials/credentials.module';
import { RealtimeModule } from '../realtime/realtime.module';

@Module({
  imports: [CloudModule, CredentialsModule, RealtimeModule],
  controllers: [MetricsController],
  providers: [MetricsService, MetricsAggregatorService],
  exports: [MetricsService, MetricsAggregatorService],
})
export class MetricsModule {}