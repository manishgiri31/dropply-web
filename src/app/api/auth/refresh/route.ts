import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import {
  REFRESH_COOKIE_NAME,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "@/lib/auth/jwt";
import { sha256Hex } from "@/lib/crypto/encryption";
import { clearAuthCookies, setAuthCookies } from "@/lib/auth/cookies";

export async function POST(req: NextRequest) {
  try {
    const rawRefresh = req.cookies.get(REFRESH_COOKIE_NAME)?.value;
    if (!rawRefresh) {
      return NextResponse.json({ error: "Missing refresh token" }, { status: 401 });
    }

    const payload = await verifyRefreshToken(rawRefresh);
    if (!payload) {
      const res = NextResponse.json({ error: "Invalid refresh token" }, { status: 401 });
      return clearAuthCookies(res);
    }

    const tokenHash = sha256Hex(rawRefresh);
    const session = await prisma.userSession.findUnique({
      where: { id: payload.sid },
      include: { user: true },
    });

    if (
      !session ||
      session.revokedAt !== null ||
      session.expiresAt <= new Date() ||
      session.refreshToken !== tokenHash ||
      !session.user.isActive
    ) {
      // Possible refresh token reuse — revoke session
      if (session && session.revokedAt === null) {
        await prisma.userSession.update({
          where: { id: session.id },
          data: { revokedAt: new Date() },
        });
      }
      const res = NextResponse.json({ error: "Session revoked or expired" }, { status: 401 });
      return clearAuthCookies(res);
    }

    const verified = Boolean(
      session.user.mobileVerified ||
        session.user.emailVerified ||
        session.user.role === "ADMIN" ||
        session.user.role === "SUPER_ADMIN"
    );

    const { token: nextRefreshToken } = await signRefreshToken({
      sub: session.userId,
      sid: session.id,
    });

    await prisma.userSession.update({
      where: { id: session.id },
      data: {
        refreshToken: sha256Hex(nextRefreshToken),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    const nextAccessToken = await signAccessToken({
      sub: session.userId,
      sid: session.id,
      role: session.user.role,
      verified,
    });

    const response = NextResponse.json({ ok: true, verified });
    return setAuthCookies(response, nextAccessToken, nextRefreshToken);
  } catch (err) {
    console.error("Refresh error:", err);
    return NextResponse.json({ error: "Token refresh failed" }, { status: 500 });
  }
}
