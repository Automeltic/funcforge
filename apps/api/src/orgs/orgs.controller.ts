import { Body, Controller, Get, Patch, UseGuards, Req } from '@nestjs/common';
import { IsString, MinLength } from 'class-validator';
import { OrgsService } from './orgs.service';
import { JwtAuthGuard, AuthedRequest } from '../auth/jwt-auth.guard';

class UpdateOrgDto {
  @IsString() @MinLength(2) name?: string;
}

@Controller('orgs')
@UseGuards(JwtAuthGuard)
export class OrgsController {
  constructor(private orgs: OrgsService) {}

  @Get('me')
  me(@Req() req: AuthedRequest) {
    return this.orgs.getMyOrg(req.user.orgId);
  }

  @Patch('me')
  update(@Req() req: AuthedRequest, @Body() dto: UpdateOrgDto) {
    return this.orgs.updateOrg(req.user.orgId, dto);
  }
}