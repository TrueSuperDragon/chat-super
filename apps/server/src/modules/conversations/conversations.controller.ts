import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface.js';
import { ConversationsService } from './conversations.service.js';
import { CreateDirectConversationDto } from './dto/create-direct-conversation.dto.js';
import { CreateGroupConversationDto } from './dto/create-group-conversation.dto.js';

@Controller('conversations')
@UseGuards(JwtAuthGuard)
export class ConversationsController {
  public constructor(private readonly conversationsService: ConversationsService) {}

  @Get()
  public getConversations(@Req() request: AuthenticatedRequest) {
    return this.conversationsService.listForUser(request.user.sub);
  }

  @Get(':conversationId')
  public getConversation(@Req() request: AuthenticatedRequest, @Param('conversationId') conversationId: string) {
    return this.conversationsService.getConversationById(request.user.sub, conversationId);
  }

  @Post('direct')
  public createDirectConversation(@Req() request: AuthenticatedRequest, @Body() dto: CreateDirectConversationDto) {
    return this.conversationsService.createDirectConversation(request.user.sub, dto.targetUserId);
  }

  @Post('group')
  public createGroupConversation(@Req() request: AuthenticatedRequest, @Body() dto: CreateGroupConversationDto) {
    return this.conversationsService.createGroupConversation(
      request.user.sub,
      dto.name,
      dto.memberIds,
      dto.avatarUrl,
    );
  }
}
