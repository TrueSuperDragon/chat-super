import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';
import { ensureLobbyMembershipForAllUsers } from './ensure-lobby-membership.js';
import { loadEnvironment } from './load-env.js';

loadEnvironment();
const prisma: PrismaClient = new PrismaClient();

const main = async (): Promise<void> => {
  const passwordHash: string = await argon2.hash('123456');

  const users = await Promise.all([
    prisma.user.upsert({
      where: { username: 'superDragon' },
      update: {
        loginId: 'superDragon',
      },
      create: {
        loginId: 'superDragon',
        username: 'superDragon',
        displayName: 'superDragon',
        slogan: 'be water my friend',
        passwordHash,
      },
    }),
    prisma.user.upsert({
      where: { username: 'zhenZhen' },
      update: {
        loginId: 'zhenZhen',
      },
      create: {
        loginId: 'zhenZhen',
        username: 'zhenZhen',
        displayName: 'zhenZhen',
        slogan: '把普通日子过得闪闪发光',
        passwordHash,
      },
    }),
  ]);

  await prisma.contact.upsert({
    where: {
      ownerId_targetId: {
        ownerId: users[0].id,
        targetId: users[1].id,
      },
    },
    update: {},
    create: {
      ownerId: users[0].id,
      targetId: users[1].id,
    },
  });

  await ensureLobbyMembershipForAllUsers(prisma);
};

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
