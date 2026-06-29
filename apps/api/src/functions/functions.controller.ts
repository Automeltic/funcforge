import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
  Req,
} from '@nestjs/common';
import {
  IsIn,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { FunctionsService } from './functions.service';
import { JwtAuthGuard, AuthedRequest } from '../auth/jwt-auth.guard';
import { RUNTIMES, CLOUD_PROVIDERS } from '@funcforge/shared';

class CreateFunctionDto {
  @IsString() @MinLength(2) name: string;
  @IsIn(RUNTIMES) runtime: string;
  @IsIn(CLOUD_PROVIDERS) cloudTarget: string;
  @IsOptional() @IsString() projectId?: string;
}

class UpdateFunctionDto {
  @IsOptional() @IsString() @MinLength(2) name?: string;
  @IsOptional() @IsIn(CLOUD_PROVIDERS) cloudTarget?: string;
  @IsOptional() @IsString() projectId?: string | null;
}

class FunctionConfigDto {
  @IsNumber() @Min(1) memory: number;
  @IsNumber() @Min(1) timeout: number;
  @IsObject() envVars: Record<string, string>;
  @IsOptional() @IsNumber() @Min(0) concurrency?: number;
}

class CreateVersionDto {
  @IsString() code: string;
  @ValidateNested() @Type(() => FunctionConfigDto)
  config: FunctionConfigDto;
  @IsOptional() @IsString() versionTag?: string;
}

class InvokeDto {
  @IsOptional() @IsObject() payload?: unknown;
}

@Controller('functions')
@UseGuards(JwtAuthGuard)
export class FunctionsController {
  constructor(private functions: FunctionsService) {}

  @Get()
  list(@Req() req: AuthedRequest) {
    return this.functions.list(req.user.orgId);
  }

  @Post()
  create(@Req() req: AuthedRequest, @Body() dto: CreateFunctionDto) {
    return this.functions.create(req.user.orgId, dto as any);
  }

  @Get(':id')
  get(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.functions.get(req.user.orgId, id);
  }

  @Put(':id')
  update(@Req() req: AuthedRequest, @Param('id') id: string, @Body() dto: UpdateFunctionDto) {
    return this.functions.update(req.user.orgId, id, dto as any);
  }

  @Delete(':id')
  remove(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.functions.remove(req.user.orgId, id);
  }

  @Get(':id/versions')
  listVersions(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.functions.listVersions(req.user.orgId, id);
  }

  @Post(':id/versions')
  createVersion(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Body() dto: CreateVersionDto,
  ) {
    return this.functions.createVersion(req.user.orgId, id, dto as any);
  }

  @Get(':id/versions/:versionId')
  getVersion(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Param('versionId') versionId: string,
  ) {
    return this.functions.getVersion(req.user.orgId, id, versionId);
  }

  @Post(':id/invoke')
  invoke(@Req() req: AuthedRequest, @Param('id') id: string, @Body() dto: InvokeDto) {
    return this.functions.invoke(req.user.orgId, id, dto.payload);
  }
}