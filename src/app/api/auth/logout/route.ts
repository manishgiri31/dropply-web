import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthSession } from "@/lib/auth/rbac";
import { clearAuthCookies } from "@/lib/auth/cookies";

export async function POST() {
  try {
    const auth = await getAuthSession();
    if (auth) {
      await prisma.userSession.updateMany({
        where: { id: auth.sessionId, revokedAt: null },
        data: { revokedAt: new Date(), isActive: false },
      });
    }
    const response = NextResponse.json({ ok: true });
    return clearAuthCookies(response);
  } catch {
    const response = NextResponse.json({ ok: true });
    return clearAuthCookies(response);
  }
}
