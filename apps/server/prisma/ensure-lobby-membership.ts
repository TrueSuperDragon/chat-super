import { ConversationType, PrismaClient } from '@prisma/client';

const DEFAULT_LOBBY_NAME = '大厅聊天室';
const DEFAULT_LOBBY_AVATAR_URL = '/uploads/chatRoom.jpg';

interface EnsureLobbyResult {
  addedCount: number;
  created: boolean;
  lobbyId: string | null;
}

export const ensureLobbyMembershipForAllUsers = async (
  prisma: PrismaClient,
): Promise<EnsureLobbyResult> => {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'asc' },
    select: { id: true },
  });

  if (users.length === 0) {
    return {
      addedCount: 0,
      created: false,
      lobbyId: null,
    };
  }

  const existingLobby = await prisma.conversation.findFirst({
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

  let lobbyId = existingLobby?.id ?? null;
  let lobbyGroupId = existingLobby?.group?.id ?? null;
  let created = false;

  if (!lobbyId || !lobbyGroupId) {
    const ownerUser = users[0];
    if (!ownerUser) {
      return {
        addedCount: 0,
        created: false,
        lobbyId: null,
      };
    }

    const createdLobby = await prisma.conversation.create({
      data: {
        type: ConversationType.GROUP,
        title: DEFAULT_LOBBY_NAME,
        avatarUrl: DEFAULT_LOBBY_AVATAR_URL,
        members: {
          create: {
            userId: ownerUser.id,
          },
        },
        group: {
          create: {
            ownerId: ownerUser.id,
            name: DEFAULT_LOBBY_NAME,
            members: {
              create: {
                userId: ownerUser.id,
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

    lobbyId = createdLobby.id;
    lobbyGroupId = createdLobby.group?.id ?? null;
    created = true;
  }

  if (!lobbyId || !lobbyGroupId) {
    throw new Error('大厅聊天室创建失败');
  }

  if (!existingLobby?.avatarUrl?.trim() && !created) {
    await prisma.conversation.update({
      where: {
        id: lobbyId,
      },
      data: {
        avatarUrl: DEFAULT_LOBBY_AVATAR_URL,
      },
    });
  }

  const [conversationMembers, groupMembers] = await Promise.all([
    prisma.conversationMember.findMany({
      where: { conversationId: lobbyId },
      select: { userId: true },
    }),
    prisma.groupMember.findMany({
      where: { groupId: lobbyGroupId },
      select: { userId: true },
    }),
  ]);

  const conversationMemberIds = new Set(conversationMembers.map((member) => member.userId));
  const groupMemberIds = new Set(groupMembers.map((member) => member.userId));

  const missingConversationMembers = users
    .filter((user) => !conversationMemberIds.has(user.id))
    .map((user) => ({
      conversationId: lobbyId as string,
      userId: user.id,
    }));

  const missingGroupMembers = users
    .filter((user) => !groupMemberIds.has(user.id))
    .map((user) => ({
      groupId: lobbyGroupId as string,
      userId: user.id,
      role: 'member',
    }));

  if (missingConversationMembers.length > 0) {
    await prisma.conversationMember.createMany({
      data: missingConversationMembers,
      skipDuplicates: true,
    });
  }

  if (missingGroupMembers.length > 0) {
    await prisma.groupMember.createMany({
      data: missingGroupMembers,
      skipDuplicates: true,
    });
  }

  return {
    addedCount: missingConversationMembers.length,
    created,
    lobbyId,
  };
};
