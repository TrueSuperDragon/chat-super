import { PrismaClient } from '@prisma/client';
import { ensureLobbyMembershipForAllUsers } from './ensure-lobby-membership.js';
import { loadEnvironment } from './load-env.js';

loadEnvironment();
const prisma: PrismaClient = new PrismaClient();

const main = async (): Promise<void> => {
  const result = await ensureLobbyMembershipForAllUsers(prisma);

  if (!result.lobbyId) {
    console.log('没有用户，跳过大厅补数。');
    return;
  }

  console.log(
    `大厅补数完成: lobbyId=${result.lobbyId}, created=${result.created}, addedCount=${result.addedCount}`,
  );
};

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
