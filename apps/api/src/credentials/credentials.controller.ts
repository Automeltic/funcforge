import { Body, Controller, Delete, Get, Param, Post, UseGuards, Req } from '@nestjs/common';
import { IsIn, IsObject } from 'class-validator';
import { CredentialsService } from './credentials.service';
import { JwtAuthGuard, AuthedRequest } from '../auth/jwt-auth.guard';
import { CLOUD_PROVIDERS } from '@funcforge/shared';

class UpsertCredDto {
  @IsIn(CLOUD_PROVIDERS) provider: string;
  @IsObject() payload: Record<string, unknown>;
}

@Controller('credentials')
@UseGuards(JwtAuthGuard)
export class CredentialsController {
  constructor(private creds: CredentialsService) {}

  @Get()
  list(@Req() req: AuthedRequest) {
    return this.creds.list(req.user.orgId);
  }

  @Post()
  upsert(@Req() req: AuthedRequest, @Body() dto: UpsertCredDto) {
    return this.creds.upsert(req.user.orgId, dto.provider as any, dto.payload);
  }

  @Delete(':id')
  remove(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.creds.remove(req.user.orgId, id);
  }
}