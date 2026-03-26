import { Injectable, NotFoundException } from '@nestjs/common';
import { ConversationsService } from '../conversations/conversations.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class GroupsService {
  public constructor(
    private readonly prismaService: PrismaService,
    private readonly conversationsService: ConversationsService,
  ) {}

  public async getGroupMembers(userId: string, conversationId: string) {
    await this.conversationsService.ensureMembership(conversationId, userId);

    const group = await this.prismaService.group.findUnique({
      where: { conversationId },
      include: {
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
      },
    });

    if (!group) {
      throw new NotFoundException('群聊不存在');
    }

    return group.members.map((member) => ({
      id: member.user.id,
      username: member.user.username,
      displayName: member.user.displayName,
      slogan: member.user.slogan,
      avatarUrl: member.user.avatarUrl,
      role: member.role,
    }));
  }
}
