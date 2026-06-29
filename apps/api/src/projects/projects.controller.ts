import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards, Req } from '@nestjs/common';
import { IsString, MinLength } from 'class-validator';
import { ProjectsService } from './projects.service';
import { JwtAuthGuard, AuthedRequest } from '../auth/jwt-auth.guard';

class CreateProjectDto {
  @IsString() @MinLength(2) name!: string;
}

class UpdateProjectDto {
  @IsString() @MinLength(2) name!: string;
}

@Controller('projects')
@UseGuards(JwtAuthGuard)
export class ProjectsController {
  constructor(private projects: ProjectsService) {}

  @Get()
  list(@Req() req: AuthedRequest) {
    return this.projects.list(req.user.orgId);
  }

  @Post()
  create(@Req() req: AuthedRequest, @Body() dto: CreateProjectDto) {
    return this.projects.create(req.user.orgId, dto.name);
  }

  @Get(':id')
  get(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.projects.get(req.user.orgId, id);
  }

  @Patch(':id')
  rename(@Req() req: AuthedRequest, @Param('id') id: string, @Body() dto: UpdateProjectDto) {
    return this.projects.rename(req.user.orgId, id, dto.name);
  }

  @Delete(':id')
  remove(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.projects.remove(req.user.orgId, id);
  }
}