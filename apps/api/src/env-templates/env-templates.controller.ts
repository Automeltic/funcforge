import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { EnvTemplatesService } from './env-templates.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CLOUD_PROVIDERS, ENVIRONMENTS } from '@funcforge/shared';
import { NotFoundException } from '@nestjs/common';

@Controller('env-templates')
@UseGuards(JwtAuthGuard)
export class EnvTemplatesController {
  constructor(private templates: EnvTemplatesService) {}

  @Get()
  list() {
    return this.templates.list();
  }

  @Get(':environment/:provider')
  get(@Param('environment') env: string, @Param('provider') provider: string) {
    if (!ENVIRONMENTS.includes(env as any)) throw new NotFoundException('Invalid environment');
    if (!CLOUD_PROVIDERS.includes(provider as any)) throw new NotFoundException('Invalid provider');
    return this.templates.get(env as any, provider as any);
  }
}