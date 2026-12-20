import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import { clearAuthCookies } from "@/lib/auth/cookies";

export async function POST() {
  const guard = await requireAuth();
  if (!guard.ok) return guard.response;

  await prisma.userSession.updateMany({
    where: { userId: guard.auth.userId, revokedAt: null },
    data: { revokedAt: new Date(), isActive: false },
  });

  const res = NextResponse.json({ ok: true, message: "Signed out from all active devices." });
  return clearAuthCookies(res);
}
