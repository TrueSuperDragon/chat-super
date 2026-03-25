import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { GroupsService } from './groups.service.js';

@Controller('groups')
@UseGuards(JwtAuthGuard)
export class GroupsController {
  public constructor(private readonly groupsService: GroupsService) {}

  @Get(':conversationId/members')
  public getGroupMembers(@Param('conversationId') conversationId: string) {
    return this.groupsService.getGroupMembers(conversationId);
  }
}
