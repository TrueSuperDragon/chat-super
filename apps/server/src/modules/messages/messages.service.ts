import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { MessageType, Prisma } from '@prisma/client';
import { ConversationsService } from '../conversations/conversations.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

const messageInclude = {
  sender: {
    select: {
      id: true,
      username: true,
      displayName: true,
      slogan: true,
      avatarUrl: true,
    },
  },
  attachment: true,
  replyToMessage: {
    include: {
      sender: {
        select: {
          id: true,
          displayName: true,
          username: true,
        },
      },
    },
  },
} satisfies Prisma.MessageInclude;

@Injectable()
export class MessagesService {
  private static readonly DEFAULT_MESSAGE_PAGE_SIZE = 30;

  public constructor(
    private readonly prismaService: PrismaService,
    private readonly conversationsService: ConversationsService,
  ) {}

  public async listMessages(
    userId: string,
    conversationId: string,
    options?: {
      beforeSequence?: number;
      limit?: number;
    },
  ) {
    await this.conversationsService.ensureMembership(conversationId, userId);

    const pageSize = Math.max(1, Math.min(options?.limit ?? MessagesService.DEFAULT_MESSAGE_PAGE_SIZE, 50));

    const messages = await this.prismaService.message.findMany({
      where: {
        conversationId,
        ...(options?.beforeSequence
          ? {
              sequence: {
                lt: options.beforeSequence,
              },
            }
          : {}),
      },
      include: messageInclude,
      orderBy: { sequence: 'desc' },
      take: pageSize + 1,
    });

    const hasMore = messages.length > pageSize;
    const pageMessages = hasMore ? messages.slice(0, pageSize) : messages;

    return {
      items: pageMessages.reverse().map((message) => this.mapMessage(message)),
      hasMore,
    };
  }

  public async sendMessage(
    userId: string,
    input: {
      conversationId: string;
      type: MessageType;
      content: string;
      clientMessageId: string;
      attachmentId?: string;
      replyToMessageId?: string;
    },
  ) {
    await this.conversationsService.ensureMembership(input.conversationId, userId);
    await this.validateMessageRelations(input.conversationId, input.replyToMessageId);

    const existingMessage = await this.prismaService.message.findUnique({
      where: {
        conversationId_clientMessageId: {
          conversationId: input.conversationId,
          clientMessageId: input.clientMessageId,
        },
      },
      include: messageInclude,
    });

    if (existingMessage) {
      return this.mapMessage(existingMessage);
    }

    const createdMessage = await this.prismaService.$transaction(async (transactionClient) => {
      const updatedConversation = await transactionClient.conversation.update({
        where: { id: input.conversationId },
        data: {
          sequence: {
            increment: 1,
          },
        },
        select: {
          sequence: true,
        },
      });

      const messageCreateData: Prisma.MessageUncheckedCreateInput = {
        conversationId: input.conversationId,
        senderId: userId,
        type: input.type,
        content: input.content,
        clientMessageId: input.clientMessageId,
        attachmentId: input.attachmentId ?? null,
        replyToMessageId: input.replyToMessageId ?? null,
        sequence: updatedConversation.sequence,
      };

      const message = await transactionClient.message.create({
        data: messageCreateData,
        include: messageInclude,
      });

      await transactionClient.conversation.update({
        where: { id: input.conversationId },
        data: {
          latestMessageId: message.id,
          updatedAt: new Date(),
        },
      });

      return message;
    });

    return this.mapMessage(createdMessage);
  }

  public async recallMessage(userId: string, messageId: string) {
    const rawMessage = await this.prismaService.message.findUnique({
      where: { id: messageId },
      include: messageInclude,
    });

    if (!rawMessage) {
      throw new NotFoundException('消息不存在');
    }

    if (rawMessage.senderId !== userId) {
      throw new ForbiddenException('只能撤回自己的消息');
    }

    if (rawMessage.recalledAt) {
      return this.mapMessage(rawMessage);
    }

    const recalledMessage = await this.prismaService.message.update({
      where: { id: messageId },
      data: {
        recalledAt: new Date(),
      },
      include: messageInclude,
    });

    return this.mapMessage(recalledMessage);
  }

  public async markRead(userId: string, conversationId: string, messageId: string): Promise<void> {
    await this.conversationsService.ensureMembership(conversationId, userId);
    await this.ensureMessageBelongsToConversation(messageId, conversationId);

    await this.prismaService.messageReadReceipt.upsert({
      where: {
        messageId_userId: {
          messageId,
          userId,
        },
      },
      update: {
        readAt: new Date(),
      },
      create: {
        messageId,
        userId,
      },
    });

    await this.conversationsService.markLastRead(conversationId, userId, messageId);
  }

  private async ensureMessageBelongsToConversation(messageId: string, conversationId: string): Promise<void> {
    const message = await this.prismaService.message.findFirst({
      where: {
        id: messageId,
        conversationId,
      },
      select: {
        id: true,
      },
    });

    if (!message) {
      throw new NotFoundException('消息不存在或不属于当前会话');
    }
  }

  private async validateMessageRelations(conversationId: string, replyToMessageId?: string): Promise<void> {
    if (!replyToMessageId) {
      return;
    }

    await this.ensureMessageBelongsToConversation(replyToMessageId, conversationId);
  }

  private mapMessage(message: Prisma.MessageGetPayload<{ include: typeof messageInclude }>) {
    return {
      id: message.id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      sender: message.sender,
      type: message.type,
      content: message.content,
      clientMessageId: message.clientMessageId,
      attachment: message.attachment,
      replyToMessage: message.replyToMessage
        ? {
            id: message.replyToMessage.id,
            content: message.replyToMessage.recalledAt ? '原消息已撤回' : message.replyToMessage.content,
            sender: message.replyToMessage.sender,
            recalledAt: message.replyToMessage.recalledAt,
          }
        : null,
      recalledAt: message.recalledAt,
      sequence: message.sequence,
      createdAt: message.createdAt,
    };
  }
}
