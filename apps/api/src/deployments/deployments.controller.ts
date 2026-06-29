import { Body, Controller, Get, Param, Post, UseGuards, Req } from '@nestjs/common';
import { IsIn, IsOptional, IsString, IsBoolean } from 'class-validator';
import { DeploymentsService } from './deployments.service';
import { JwtAuthGuard, AuthedRequest } from '../auth/jwt-auth.guard';
import { ENVIRONMENTS } from '@funcforge/shared';

class DeployDto {
  @IsString() versionId: string;
  @IsIn(ENVIRONMENTS) environment: string;
  @IsOptional() @IsBoolean() rollbackOnError?: boolean;
}

@Controller('functions/:id')
@UseGuards(JwtAuthGuard)
export class DeploymentsController {
  constructor(private deployments: DeploymentsService) {}

  @Post('deploy')
  deploy(@Req() req: AuthedRequest, @Param('id') id: string, @Body() dto: DeployDto) {
    return this.deployments.trigger(req.user.orgId, id, dto as any);
  }

  @Get('deployments')
  list(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.deployments.list(req.user.orgId, id);
  }

  @Get('deployments/:deploymentId')
  get(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Param('deploymentId') deploymentId: string,
  ) {
    return this.deployments.get(req.user.orgId, id, deploymentId);
  }

  @Post('rollback')
  rollback(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.deployments.rollback(req.user.orgId, id);
  }
}