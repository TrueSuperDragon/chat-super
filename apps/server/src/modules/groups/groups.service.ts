import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class GroupsService {
  public constructor(private readonly prismaService: PrismaService) {}

  public async getGroupMembers(conversationId: string) {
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

    return group?.members.map((member) => ({
      id: member.user.id,
      username: member.user.username,
      displayName: member.user.displayName,
      slogan: member.user.slogan,
      avatarUrl: member.user.avatarUrl,
      role: member.role,
    })) ?? [];
  }
}
