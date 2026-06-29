import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import type { RealtimeMetricEvent } from '@funcforge/shared';

@WebSocketGateway({
  cors: { origin: process.env.CORS_ORIGIN || '*' },
  namespace: '/realtime',
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger('Realtime');

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  emitMetric(event: RealtimeMetricEvent): void {
    if (this.server) {
      this.server.emit('metric', event);
    }
  }

  emitDeployment(event: { deploymentId: string; status: string; functionId: string }): void {
    if (this.server) {
      this.server.emit('deployment', event);
    }
  }
}