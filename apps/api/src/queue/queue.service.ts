import { Injectable, OnModuleDestroy, Logger } from '@nestjs/common';
import { Queue, QueueEvents } from 'bullmq';
import IORedis from 'ioredis';
import type { DeploymentJobPayload } from '@funcforge/shared';

export const DEPLOYMENT_QUEUE = 'deployments';

@Injectable()
export class QueueService implements OnModuleDestroy {
  private readonly logger = new Logger('Queue');
  readonly connection: IORedis;
  readonly queue: Queue;
  readonly events: QueueEvents;

  constructor() {
    const url = process.env.REDIS_URL || 'redis://localhost:6379';
    this.connection = new IORedis(url, { maxRetriesPerRequest: null });
    this.queue = new Queue(DEPLOYMENT_QUEUE, { connection: this.connection as any });
    this.events = new QueueEvents(DEPLOYMENT_QUEUE, { connection: this.connection.duplicate() as any });
  }

  async enqueueDeployment(payload: DeploymentJobPayload): Promise<string> {
    const job = await this.queue.add('deploy', payload as any, {
      attempts: 1,
      removeOnComplete: 100,
      removeOnFail: 200,
    });
    this.logger.log(`Enqueued deployment ${payload.deploymentId} as job ${job.id}`);
    return job.id!;
  }

  async onModuleDestroy() {
    await this.queue.close();
    await this.events.close();
    this.connection.disconnect();
  }
}