import { Injectable, NotFoundException } from '@nestjs/common';
import { ConversationType, Prisma } from '@prisma/client';
import { ContactsService } from '../contacts/contacts.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { buildDirectConversationKey } from './utils/build-direct-conversation-key.js';

const conversationInclude = {
  members: {
    include: {
      user: {
        select: {
          id: true,
          username: true,
          displayName: true,
          slogan: true,
          avatarUrl: true,
        },
      },
    },
  },
  group: true,
  messages: {
    take: 1,
    orderBy: { sequence: 'desc' as const },
    include: {
      sender: {
        select: {
          id: true,
          displayName: true,
          username: true,
          slogan: true,
        },
      },
      attachment: true,
      replyToMessage: true,
    },
  },
} satisfies Prisma.ConversationInclude;

const DEFAULT_LOBBY_NAME = '大厅聊天室';
const DEFAULT_LOBBY_AVATAR_URL = '/uploads/chatRoom.jpg';
type ConversationPayload = Prisma.ConversationGetPayload<{ include: typeof conversationInclude }>;

@Injectable()
export class ConversationsService {
  public constructor(
    private readonly prismaService: PrismaService,
    private readonly contactsService: ContactsService,
  ) {}

  public async ensureLobbyMembership(userId: string) {
    const existingLobby = await this.prismaService.conversation.findFirst({
      where: {
        type: ConversationType.GROUP,
        group: {
          name: DEFAULT_LOBBY_NAME,
        },
      },
      select: {
        id: true,
        avatarUrl: true,
        group: {
          select: {
            id: true,
          },
        },
      },
    });

    if (!existingLobby?.group) {
      const createdLobby = await this.prismaService.conversation.create({
        data: {
          type: ConversationType.GROUP,
          title: DEFAULT_LOBBY_NAME,
          avatarUrl: DEFAULT_LOBBY_AVATAR_URL,
          members: {
            create: {
              userId,
            },
          },
          group: {
            create: {
              ownerId: userId,
              name: DEFAULT_LOBBY_NAME,
              members: {
                create: {
                  userId,
                  role: 'owner',
                },
              },
            },
          },
        },
        select: {
          id: true,
          group: {
            select: {
              id: true,
            },
          },
        },
      });

      return createdLobby.id;
    }

    if (!existingLobby.avatarUrl?.trim()) {
      await this.prismaService.conversation.update({
        where: {
          id: existingLobby.id,
        },
        data: {
          avatarUrl: DEFAULT_LOBBY_AVATAR_URL,
        },
      });
    }

    await this.prismaService.conversationMember.upsert({
      where: {
        conversationId_userId: {
          conversationId: existingLobby.id,
          userId,
        },
      },
      update: {},
      create: {
        conversationId: existingLobby.id,
        userId,
      },
    });

    await this.prismaService.groupMember.upsert({
      where: {
        groupId_userId: {
          groupId: existingLobby.group.id,
          userId,
        },
      },
      update: {},
      create: {
        groupId: existingLobby.group.id,
        userId,
        role: 'member',
      },
    });

    return existingLobby.id;
  }

  public async listForUser(userId: string) {
    const conversations = await this.prismaService.conversation.findMany({
      where: {
        members: {
          some: { userId },
        },
      },
      include: conversationInclude,
      orderBy: { updatedAt: 'desc' },
    });

    const directAliasMap = await this.getDirectConversationAliasMap(userId, conversations);
    return conversations.map((conversation) => this.mapConversation(userId, conversation, directAliasMap));
  }

  public async getConversationById(userId: string, conversationId: string) {
    const conversation = await this.prismaService.conversation.findFirst({
      where: {
        id: conversationId,
        members: {
          some: { userId },
        },
      },
      include: conversationInclude,
    });

    if (!conversation) {
      throw new NotFoundException('会话不存在');
    }

    const directAliasMap = await this.getDirectConversationAliasMap(userId, [conversation]);
    return this.mapConversation(userId, conversation, directAliasMap);
  }

  public async createDirectConversation(userId: string, targetUserId: string) {
    await this.contactsService.ensureMutualContact(userId, targetUserId);

    const directKey = buildDirectConversationKey(userId, targetUserId);
    const conversationByKey = await this.prismaService.conversation.findUnique({
      where: { directKey },
      include: conversationInclude,
    });
    if (conversationByKey) {
      const directAliasMap = await this.getDirectConversationAliasMap(userId, [conversationByKey]);
      return this.mapConversation(userId, conversationByKey, directAliasMap);
    }

    const legacyConversation = await this.findDirectConversationByMembers(userId, targetUserId);
    if (legacyConversation) {
      const attachedConversation = await this.attachDirectKey(legacyConversation.id, directKey, userId, legacyConversation);
      const directAliasMap = await this.getDirectConversationAliasMap(userId, [attachedConversation]);
      return this.mapConversation(userId, attachedConversation, directAliasMap);
    }

    try {
      const conversation = await this.prismaService.conversation.create({
        data: {
          type: ConversationType.DIRECT,
          directKey,
          members: {
            createMany: {
              data: [{ userId }, { userId: targetUserId }],
            },
          },
        },
        include: conversationInclude,
      });

      const directAliasMap = await this.getDirectConversationAliasMap(userId, [conversation]);
      return this.mapConversation(userId, conversation, directAliasMap);
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
        throw error;
      }

      const existingConversation = await this.prismaService.conversation.findUniqueOrThrow({
        where: { directKey },
        include: conversationInclude,
      });
      const directAliasMap = await this.getDirectConversationAliasMap(userId, [existingConversation]);
      return this.mapConversation(userId, existingConversation, directAliasMap);
    }
  }

  public async createGroupConversation(userId: string, name: string, memberIds: string[], avatarUrl?: string) {
    const allMembers = Array.from(new Set([userId, ...memberIds]));
    const data: Prisma.ConversationCreateInput = {
      type: ConversationType.GROUP,
      title: name,
      avatarUrl: avatarUrl ?? null,
      members: {
        createMany: {
          data: allMembers.map((memberId) => ({ userId: memberId })),
        },
      },
      group: {
        create: {
          ownerId: userId,
          name,
          members: {
            createMany: {
              data: allMembers.map((memberId) => ({
                userId: memberId,
                role: memberId === userId ? 'owner' : 'member',
              })),
            },
          },
        },
      },
    };

    const conversation = await this.prismaService.conversation.create({
      data,
      include: conversationInclude,
    });

    return this.mapConversation(userId, conversation, new Map());
  }

  public async markLastRead(conversationId: string, userId: string, messageId: string): Promise<void> {
    await this.prismaService.conversationMember.updateMany({
      where: {
        conversationId,
        userId,
      },
      data: {
        lastReadMessageId: messageId,
      },
    });
  }

  public async ensureMembership(conversationId: string, userId: string): Promise<void> {
    const membership = await this.prismaService.conversationMember.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId,
        },
      },
    });

    if (!membership) {
      throw new NotFoundException('当前用户不在会话内');
    }
  }

  private async findDirectConversationByMembers(userId: string, targetUserId: string): Promise<ConversationPayload | null> {
    return this.prismaService.conversation.findFirst({
      where: {
        type: ConversationType.DIRECT,
        members: {
          every: {
            userId: {
              in: [userId, targetUserId],
            },
          },
        },
        AND: [{ members: { some: { userId } } }, { members: { some: { userId: targetUserId } } }],
      },
      include: conversationInclude,
    });
  }

  private async attachDirectKey(
    conversationId: string,
    directKey: string,
    userId: string,
    fallbackConversation: ConversationPayload,
  ): Promise<ConversationPayload> {
    try {
      return await this.prismaService.conversation.update({
        where: { id: conversationId },
        data: { directKey },
        include: conversationInclude,
      });
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
        throw error;
      }

      const existingConversation = await this.prismaService.conversation.findUniqueOrThrow({
        where: { directKey },
        include: conversationInclude,
      });
      const isCurrentUserMember = existingConversation.members.some((member) => member.userId === userId);
      return isCurrentUserMember ? existingConversation : fallbackConversation;
    }
  }

  private async getDirectConversationAliasMap(currentUserId: string, conversations: ConversationPayload[]) {
    const peerIds = Array.from(
      new Set(
        conversations
          .filter((conversation) => conversation.type === ConversationType.DIRECT)
          .map((conversation) => conversation.members.find((member) => member.userId !== currentUserId)?.userId)
          .filter((peerId): peerId is string => Boolean(peerId)),
      ),
    );

    if (peerIds.length === 0) {
      return new Map<string, string>();
    }

    const contacts = await this.prismaService.contact.findMany({
      where: {
        ownerId: currentUserId,
        targetId: {
          in: peerIds,
        },
      },
      select: {
        targetId: true,
        alias: true,
      },
    });

    return new Map(
      contacts
        .filter((contact) => Boolean(contact.alias?.trim()))
        .map((contact) => [contact.targetId, contact.alias!.trim()]),
    );
  }

  private mapConversation(currentUserId: string, conversation: ConversationPayload, directAliasMap: Map<string, string>) {
    const latestMessage = conversation.messages[0] ?? null;
    const currentMember = conversation.members.find((member) => member.userId === currentUserId) ?? null;
    const unreadCount = latestMessage && currentMember?.lastReadMessageId !== latestMessage.id ? 1 : 0;

    if (conversation.type === ConversationType.DIRECT) {
      const peerMember = conversation.members.find((member) => member.userId !== currentUserId);
      const peer = peerMember?.user;
      const peerAlias = peerMember ? directAliasMap.get(peerMember.userId) : '';
      return {
        id: conversation.id,
        type: conversation.type,
        title: peerAlias || peer?.displayName || peer?.username || '未知联系人',
        avatarUrl: peer?.avatarUrl ?? null,
        members: conversation.members.map((member) => member.user),
        latestMessage,
        unreadCount,
      };
    }

    return {
      id: conversation.id,
      type: conversation.type,
      title: conversation.group?.name ?? conversation.title ?? '未命名群聊',
      avatarUrl: conversation.avatarUrl,
      members: conversation.members.map((member) => member.user),
      latestMessage,
      unreadCount,
      group: conversation.group,
    };
  }
}
