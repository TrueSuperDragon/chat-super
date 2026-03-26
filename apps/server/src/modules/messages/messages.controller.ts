import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { MessageType } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface.js';
import { ListMessagesQueryDto } from './dto/list-messages-query.dto.js';
import { RecallMessageDto } from './dto/recall-message.dto.js';
import { SendMessageDto } from './dto/send-message.dto.js';
import { MessagesService } from './messages.service.js';

@Controller('messages')
@UseGuards(JwtAuthGuard)
export class MessagesController {
  public constructor(private readonly messagesService: MessagesService) {}

  @Get(':conversationId')
  public getMessages(
    @Req() request: AuthenticatedRequest,
    @Param('conversationId') conversationId: string,
    @Query() query: ListMessagesQueryDto,
  ) {
    const beforeSequence = query.beforeSequence ? Number(query.beforeSequence) : undefined;
    const limit = query.limit ? Number(query.limit) : undefined;
    const options: {
      beforeSequence?: number;
      limit?: number;
    } = {};

    if (beforeSequence !== undefined) {
      options.beforeSequence = beforeSequence;
    }

    if (limit !== undefined) {
      options.limit = limit;
    }

    return this.messagesService.listMessages(request.user.sub, conversationId, {
      ...options,
    });
  }

  @Post()
  public sendMessage(@Req() request: AuthenticatedRequest, @Body() dto: SendMessageDto) {
    const payload: {
      conversationId: string;
      type: MessageType;
      content: string;
      clientMessageId: string;
      attachmentId?: string;
      replyToMessageId?: string;
    } = {
      conversationId: dto.conversationId,
      type: dto.type as MessageType,
      content: dto.content,
      clientMessageId: dto.clientMessageId,
    };
    if (dto.attachmentId) {
      payload.attachmentId = dto.attachmentId;
    }
    if (dto.replyToMessageId) {
      payload.replyToMessageId = dto.replyToMessageId;
    }
    return this.messagesService.sendMessage(request.user.sub, payload);
  }

  @Post('recall')
  public recallMessage(@Req() request: AuthenticatedRequest, @Body() dto: RecallMessageDto) {
    return this.messagesService.recallMessage(request.user.sub, dto.messageId);
  }
}
