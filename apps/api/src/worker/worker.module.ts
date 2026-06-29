import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../prisma/prisma.module';
import { CryptoModule } from '../crypto/crypto.module';
import { CloudModule } from '../cloud/cloud.module';
import { CredentialsModule } from '../credentials/credentials.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { DeploymentsModule } from '../deployments/deployments.module';
import { DeploymentProcessor } from './deployment.processor';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env.example', '.env'] }),
    PrismaModule,
    CryptoModule,
    CloudModule,
    CredentialsModule,
    RealtimeModule,
    DeploymentsModule,
  ],
  providers: [DeploymentProcessor],
})
export class WorkerModule {}