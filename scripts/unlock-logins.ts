import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const result = await prisma.user.updateMany({
    where: {
      OR: [
        { failedLoginAttempts: { gt: 0 } },
        { accountLockedUntil: { not: null } },
      ],
    },
    data: {
      failedLoginAttempts: 0,
      accountLockedUntil: null,
    },
  });
  console.log(`Unlocked ${result.count} account(s).`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
