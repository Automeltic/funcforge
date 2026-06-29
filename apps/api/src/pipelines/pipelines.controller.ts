import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards, Req } from '@nestjs/common';
import { IsArray, IsOptional, IsString, MinLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { PipelinesService } from './pipelines.service';
import { JwtAuthGuard, AuthedRequest } from '../auth/jwt-auth.guard';
import type { PipelineGraph } from '@funcforge/shared';

class GraphDto implements PipelineGraph {
  @IsArray() nodes: any[];
  @IsArray() edges: any[];
}

class CreatePipelineDto {
  @IsString() @MinLength(2) name: string;
  @ValidateNested() @Type(() => GraphDto)
  graph: GraphDto;
}

class UpdatePipelineDto {
  @IsOptional() @IsString() @MinLength(2) name?: string;
  @IsOptional() @ValidateNested() @Type(() => GraphDto) graph?: GraphDto;
}

@Controller('pipelines')
@UseGuards(JwtAuthGuard)
export class PipelinesController {
  constructor(private pipelines: PipelinesService) {}

  @Get()
  list(@Req() req: AuthedRequest) {
    return this.pipelines.list(req.user.orgId);
  }

  @Post()
  create(@Req() req: AuthedRequest, @Body() dto: CreatePipelineDto) {
    return this.pipelines.create(req.user.orgId, dto);
  }

  @Get(':id')
  get(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.pipelines.get(req.user.orgId, id);
  }

  @Put(':id')
  update(@Req() req: AuthedRequest, @Param('id') id: string, @Body() dto: UpdatePipelineDto) {
    return this.pipelines.update(req.user.orgId, id, dto);
  }

  @Delete(':id')
  remove(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.pipelines.remove(req.user.orgId, id);
  }
}