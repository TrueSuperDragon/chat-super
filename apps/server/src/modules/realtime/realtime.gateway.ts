import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { UsePipes, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MessageType } from '@prisma/client';
import type { Server, Socket } from 'socket.io';
import { AuthService } from '../auth/auth.service.js';
import { ConversationsService } from '../conversations/conversations.service.js';
import { SendMessageDto } from '../messages/dto/send-message.dto.js';
import { MessagesService } from '../messages/messages.service.js';
import { SocketMessageReadDto } from './dto/socket-message-read.dto.js';

interface AuthenticatedSocket extends Socket {
  data: {
    userId?: string;
    username?: string;
    conversationIds?: string[];
  };
}

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  private server!: Server;

  private readonly onlineUserSockets = new Map<string, Set<string>>();

  public constructor(
    private readonly configService: ConfigService,
    private readonly authService: AuthService,
    private readonly conversationsService: ConversationsService,
    private readonly messagesService: MessagesService,
  ) {}

  public async handleConnection(client: AuthenticatedSocket): Promise<void> {
    if (!this.isSocketOriginAllowed(client.handshake.headers.origin)) {
      client.disconnect();
      return;
    }

    const token = this.extractToken(client);
    if (!token) {
      client.disconnect();
      return;
    }

    try {
      const payload = await this.authService.validateSocketToken(token);
      client.data.userId = payload.sub;
      client.data.username = payload.username;
      client.join(`user:${payload.sub}`);

      const conversations = await this.conversationsService.listForUser(payload.sub);
      const conversationIds = conversations.map((conversation) => conversation.id);
      client.data.conversationIds = conversationIds;

      conversations.forEach((conversation) => {
        client.join(`conversation:${conversation.id}`);
      });

      const onlineMemberIds = Array.from(
        new Set(
          conversations
            .flatMap((conversation) => conversation.members.map((member) => member.id))
            .filter((memberId) => memberId !== payload.sub && this.onlineUserSockets.has(memberId)),
        ),
      );

      client.emit('presence.snapshot', {
        userIds: onlineMemberIds,
      });

      const becameOnline = this.markUserOnline(payload.sub, client.id);
      if (becameOnline) {
        this.emitPresenceUpdate(conversationIds, payload.sub, 'online');
      }
    } catch {
      client.disconnect();
    }
  }

  public handleDisconnect(client: AuthenticatedSocket): void {
    const userId = client.data.userId;
    if (!userId) {
      return;
    }

    const becameOffline = this.markUserOffline(userId, client.id);
    if (becameOffline) {
      this.emitPresenceUpdate(client.data.conversationIds ?? [], userId, 'offline');
    }
  }

  @SubscribeMessage('message.send')
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  public async handleSendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: SendMessageDto,
  ) {
    const userId = client.data.userId;
    if (!userId) {
      return;
    }

    const payload: {
      conversationId: string;
      type: MessageType;
      content: string;
      clientMessageId: string;
      attachmentId?: string;
      replyToMessageId?: string;
    } = {
      conversationId: body.conversationId,
      type: body.type as MessageType,
      content: body.content,
      clientMessageId: body.clientMessageId,
    };
    if (body.attachmentId) {
      payload.attachmentId = body.attachmentId;
    }
    if (body.replyToMessageId) {
      payload.replyToMessageId = body.replyToMessageId;
    }
    const message = await this.messagesService.sendMessage(userId, payload);

    this.server.to(`conversation:${body.conversationId}`).emit('message.new', message);
    client.emit('message.ack', {
      conversationId: body.conversationId,
      clientMessageId: body.clientMessageId,
      messageId: message.id,
      sequence: message.sequence,
    });

    return message;
  }

  @SubscribeMessage('message.recall')
  public async handleRecallMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: { messageId: string },
  ) {
    const userId = client.data.userId;
    if (!userId) {
      return;
    }

    const message = await this.messagesService.recallMessage(userId, body.messageId);
    this.server.to(`conversation:${message.conversationId}`).emit('message.recall', message);
    return message;
  }

  @SubscribeMessage('message.read')
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  public async handleMessageRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: SocketMessageReadDto,
  ) {
    const userId = client.data.userId;
    if (!userId) {
      return;
    }

    await this.messagesService.markRead(userId, body.conversationId, body.messageId);
    this.server.to(`conversation:${body.conversationId}`).emit('message.read', {
      conversationId: body.conversationId,
      messageId: body.messageId,
      userId,
    });
  }

  @SubscribeMessage('conversation.sync')
  public async handleConversationSync(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: { conversationId: string; lastSequence?: number },
  ) {
    const userId = client.data.userId;
    if (!userId) {
      return;
    }

    const { items: messages } = await this.messagesService.listMessages(userId, body.conversationId);
    const syncedMessages = body.lastSequence ? messages.filter((message) => message.sequence > body.lastSequence!) : messages;

    client.emit('conversation.sync', {
      conversationId: body.conversationId,
      messages: syncedMessages,
    });
  }

  private extractToken(client: Socket): string | null {
    const handshakeAuthToken = client.handshake.auth.token;
    if (typeof handshakeAuthToken === 'string' && handshakeAuthToken.length > 0) {
      return handshakeAuthToken;
    }

    const authorizationHeader = client.handshake.headers.authorization;
    if (!authorizationHeader) {
      return null;
    }

    const [type, token] = authorizationHeader.split(' ');
    if (type === 'Bearer' && token) {
      return token;
    }

    return null;
  }

  private isSocketOriginAllowed(originHeader?: string | string[]): boolean {
    const configuredOrigin = this.configService.get<string>('CORS_ORIGIN', 'http://localhost:5173');
    const allowedOrigins = configuredOrigin
      .split(',')
      .map((origin: string) => origin.trim())
      .filter((origin: string) => origin.length > 0);
    if (allowedOrigins.includes('*')) {
      return true;
    }

    const origin = Array.isArray(originHeader) ? originHeader[0] : originHeader;
    if (!origin) {
      return true;
    }

    return allowedOrigins.includes(origin);
  }

  private markUserOnline(userId: string, socketId: string): boolean {
    const socketIds = this.onlineUserSockets.get(userId) ?? new Set<string>();
    const wasOffline = socketIds.size === 0;
    socketIds.add(socketId);
    this.onlineUserSockets.set(userId, socketIds);
    return wasOffline;
  }

  private markUserOffline(userId: string, socketId: string): boolean {
    const socketIds = this.onlineUserSockets.get(userId);
    if (!socketIds) {
      return false;
    }

    socketIds.delete(socketId);
    if (socketIds.size > 0) {
      return false;
    }

    this.onlineUserSockets.delete(userId);
    return true;
  }

  private emitPresenceUpdate(conversationIds: string[], userId: string, status: 'online' | 'offline'): void {
    conversationIds.forEach((conversationId) => {
      this.server.to(`conversation:${conversationId}`).emit('presence.update', {
        userId,
        status,
      });
    });
  }
}
