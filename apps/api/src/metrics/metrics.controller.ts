import { Controller, Get, Param, Query, UseGuards, Req } from '@nestjs/common';
import { MetricsService } from './metrics.service';
import { JwtAuthGuard, AuthedRequest } from '../auth/jwt-auth.guard';

@Controller()
@UseGuards(JwtAuthGuard)
export class MetricsController {
  constructor(private metrics: MetricsService) {}

  @Get('functions/:id/metrics')
  get(@Req() req: AuthedRequest, @Param('id') id: string, @Query('hours') hours?: string) {
    return this.metrics.getMetrics(req.user.orgId, id, hours ? Number(hours) : 24);
  }

  @Get('metrics/cost')
  cost(@Req() req: AuthedRequest) {
    return this.metrics.costSummary(req.user.orgId);
  }

  @Get('metrics/cold-starts')
  coldStarts(@Req() req: AuthedRequest) {
    return this.metrics.coldStartInsights(req.user.orgId);
  }
}