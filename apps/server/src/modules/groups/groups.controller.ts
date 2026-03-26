import { Controller, Get, Param, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface.js';
import { GroupsService } from './groups.service.js';

@Controller('groups')
@UseGuards(JwtAuthGuard)
export class GroupsController {
  public constructor(private readonly groupsService: GroupsService) {}

  @Get(':conversationId/members')
  public getGroupMembers(@Req() request: AuthenticatedRequest, @Param('conversationId') conversationId: string) {
    return this.groupsService.getGroupMembers(request.user.sub, conversationId);
  }
}
