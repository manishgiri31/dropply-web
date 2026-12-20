import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const res = await prisma.otpVerification.deleteMany({
    where: { expiresAt: { lte: new Date() } },
  });
  console.log(`Cleaned ${res.count} expired OTP records.`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
