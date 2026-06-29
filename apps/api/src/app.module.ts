import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { CryptoModule } from './crypto/crypto.module';
import { CredentialsModule } from './credentials/credentials.module';
import { FunctionsModule } from './functions/functions.module';
import { DeploymentsModule } from './deployments/deployments.module';
import { MetricsModule } from './metrics/metrics.module';
import { PipelinesModule } from './pipelines/pipelines.module';
import { RealtimeModule } from './realtime/realtime.module';
import { QueueModule } from './queue/queue.module';
import { EnvTemplatesModule } from './env-templates/env-templates.module';
import { ProjectsModule } from './projects/projects.module';
import { OrgsModule } from './orgs/orgs.module';
import { CloudModule } from './cloud/cloud.module';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env.example', '.env'] }),
    ScheduleModule.forRoot(),
    PrismaModule,
    CryptoModule,
    QueueModule,
    CloudModule,
    AuthModule,
    OrgsModule,
    CredentialsModule,
    ProjectsModule,
    FunctionsModule,
    DeploymentsModule,
    MetricsModule,
    PipelinesModule,
    EnvTemplatesModule,
    RealtimeModule,
  ],
  controllers: [AppController],
})
export class AppModule {}