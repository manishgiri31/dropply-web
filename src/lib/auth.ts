import bcrypt from "bcryptjs";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  type AccessTokenPayload,
  type RefreshTokenPayload,
  type JwtRole,
} from "@/lib/auth/jwt";
import {
  getAuthSession,
  requireAuth,
  createUserSessionTokens,
  getRefreshCookieValue,
  type AuthenticatedContext,
} from "@/lib/auth/rbac";
import { setAuthCookies, clearAuthCookies } from "@/lib/auth/cookies";
import { sha256Hex } from "@/lib/encryption";

export {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  getAuthSession,
  requireAuth,
  createUserSessionTokens,
  getRefreshCookieValue,
  setAuthCookies,
  clearAuthCookies,
  type AccessTokenPayload,
  type RefreshTokenPayload,
  type JwtRole,
  type AuthenticatedContext,
};

const BCRYPT_ROUNDS = 12;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/**
 * Authenticates a Dropply user by email or mobile + password against PostgreSQL `User`.
 * Enforces `isActive` and temporary account lockout (`accountLockedUntil`).
 */
export async function verifyUserCredentials(identifier: string, password: string) {
  const normalized = identifier.trim().toLowerCase();
  const digits = identifier.replace(/\D/g, "").slice(-10);

  const user = await prisma.user.findFirst({
    where: normalized.includes("@")
      ? { email: normalized }
      : { OR: [{ mobile: identifier.trim() }, { mobile: digits }, { mobile: `+91${digits}` }] },
    include: {
      buyerProfile: { select: { id: true, status: true, firmName: true } },
      supplierProfile: { select: { id: true, status: true, firmName: true } },
      adminProfile: { select: { id: true, isSuperAdmin: true } },
    },
  });

  if (!user || !user.isActive) return null;

  if (user.accountLockedUntil && user.accountLockedUntil > new Date()) {
    throw new Error("Account temporarily locked due to repeated failed attempts. Try again later.");
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    const nextAttempts = user.failedLoginAttempts + 1;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: nextAttempts,
        ...(nextAttempts >= 5
          ? { accountLockedUntil: new Date(Date.now() + 15 * 60 * 1000) }
          : {}),
      },
    });
    return null;
  }

  if (user.failedLoginAttempts > 0 || user.accountLockedUntil) {
    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, accountLockedUntil: null, lastLogin: new Date() },
    });
  }

  return user;
}

/**
 * Rotates a refresh token stored in `UserSession` (hashed with SHA-256) and mints fresh tokens.
 */
export async function rotateSessionTokens(rawRefreshToken: string) {
  const payload = await verifyRefreshToken(rawRefreshToken);
  if (!payload) return null;

  const session = await prisma.userSession.findUnique({
    where: { id: payload.sid },
    include: { user: true },
  });

  if (
    !session ||
    !session.isActive ||
    session.revokedAt !== null ||
    session.expiresAt <= new Date() ||
    !session.user.isActive
  ) {
    return null;
  }

  if (session.refreshToken !== sha256Hex(rawRefreshToken)) {
    // Possible token replay — revoke session immediately
    await prisma.userSession.update({
      where: { id: session.id },
      data: { isActive: false, revokedAt: new Date() },
    });
    return null;
  }

  const { token: nextRefreshToken } = await signRefreshToken({
    sub: session.userId,
    sid: session.id,
  });

  await prisma.userSession.update({
    where: { id: session.id },
    data: {
      refreshToken: sha256Hex(nextRefreshToken),
      lastUsedAt: new Date(),
    },
  });

  const verified = Boolean(session.user.mobileVerified || session.user.emailVerified);
  const accessToken = await signAccessToken({
    sub: session.user.id,
    sid: session.id,
    role: session.user.role,
    verified,
  });

  return {
    sessionId: session.id,
    user: session.user,
    accessToken,
    refreshToken: nextRefreshToken,
  };
}

/** Revokes a single `UserSession` record. */
export async function revokeSession(sessionId: string): Promise<void> {
  await prisma.userSession.updateMany({
    where: { id: sessionId, revokedAt: null },
    data: { isActive: false, revokedAt: new Date() },
  });
}

/** Revokes every active `UserSession` for a user. */
export async function revokeAllUserSessions(userId: string): Promise<void> {
  await prisma.userSession.updateMany({
    where: { userId, revokedAt: null },
    data: { isActive: false, revokedAt: new Date() },
  });
}

/**
 * Convenience helper for Bearer-token or cookie authentication in API routes.
 */
export async function getAuthFromRequest(req: Request): Promise<AuthenticatedContext | null> {
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    const payload = await verifyAccessToken(token);
    if (!payload) return null;

    const session = await prisma.userSession.findUnique({
      where: { id: payload.sid },
      include: {
        user: {
          include: {
            buyerProfile: { select: { id: true } },
            supplierProfile: { select: { id: true } },
          },
        },
      },
    });

    if (
      !session ||
      !session.isActive ||
      session.revokedAt !== null ||
      session.expiresAt <= new Date() ||
      !session.user.isActive
    ) {
      return null;
    }

    return {
      userId: session.user.id,
      sessionId: session.id,
      role: session.user.role as UserRole,
      verified: Boolean(session.user.mobileVerified || session.user.emailVerified),
      email: session.user.email,
      mobile: session.user.mobile,
      buyerId: session.user.buyerProfile?.id,
      supplierId: session.user.supplierProfile?.id,
    };
  }

  return getAuthSession();
}
