import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const res = await prisma.userSession.deleteMany({
    where: {
      OR: [{ revokedAt: { not: null } }, { expiresAt: { lte: new Date() } }],
    },
  });
  console.log(`Pruned ${res.count} expired/revoked sessions.`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
