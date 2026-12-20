import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

export async function GET() {
  const guard = await requireAuth();
  if (!guard.ok) return guard.response;

  const sessions = await prisma.userSession.findMany({
    where: {
      userId: guard.auth.userId,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { lastUsedAt: "desc" },
    select: {
      id: true,
      userAgent: true,
      ipAddress: true,
      deviceInfo: true,
      lastUsedAt: true,
      createdAt: true,
      expiresAt: true,
    },
  });

  return NextResponse.json({
    currentSessionId: guard.auth.sessionId,
    sessions,
  });
}
