import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
} from "./jwt";
import { sha256Hex } from "@/lib/crypto/encryption";

export interface AuthenticatedContext {
  userId: string;
  sessionId: string;
  role: UserRole;
  verified: boolean;
  email: string;
  mobile: string;
  buyerId?: string;
  supplierId?: string;
}

/**
 * Resolves and validates the current user session against PostgreSQL `UserSession`
 * so that revoked sessions are immediately rejected.
 */
export async function getAuthSession(): Promise<AuthenticatedContext | null> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  if (!accessToken) {
    return null;
  }

  const payload = await verifyAccessToken(accessToken);
  if (!payload) {
    return null;
  }

  const session = await prisma.userSession.findUnique({
    where: { id: payload.sid },
    include: {
      user: {
        include: {
          buyerProfile: { select: { id: true, status: true } },
          supplierProfile: { select: { id: true, status: true } },
        },
      },
    },
  });

  if (
    !session ||
    session.revokedAt !== null ||
    session.expiresAt <= new Date() ||
    !session.user.isActive
  ) {
    return null;
  }

  const verified = Boolean(
    session.user.mobileVerified || session.user.emailVerified
  );

  return {
    userId: session.user.id,
    sessionId: session.id,
    role: session.user.role,
    verified,
    email: session.user.email,
    mobile: session.user.mobile,
    buyerId: session.user.buyerProfile?.id,
    supplierId: session.user.supplierProfile?.id,
  };
}

export async function requireAuth(allowedRoles?: UserRole[]): Promise<
  | { ok: true; auth: AuthenticatedContext }
  | { ok: false; response: NextResponse }
> {
  const auth = await getAuthSession();
  if (!auth) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(auth.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      ),
    };
  }

  return { ok: true, auth };
}

/**
 * Creates a persistent UserSession and mints access + refresh JWTs.
 */
export async function createUserSessionTokens(params: {
  userId: string;
  role: UserRole;
  verified: boolean;
  userAgent?: string | null;
  ipAddress?: string | null;
}) {
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const tempToken = `pending-${globalThis.crypto.randomUUID()}`;

  const session = await prisma.userSession.create({
    data: {
      userId: params.userId,
      refreshToken: sha256Hex(tempToken),
      userAgent: params.userAgent ?? null,
      ipAddress: params.ipAddress ?? null,
      expiresAt,
    },
  });

  const { token: refreshToken } = await signRefreshToken({
    sub: params.userId,
    sid: session.id,
  });

  await prisma.userSession.update({
    where: { id: session.id },
    data: { refreshToken: sha256Hex(refreshToken) },
  });

  const accessToken = await signAccessToken({
    sub: params.userId,
    sid: session.id,
    role: params.role,
    verified: params.verified,
  });

  return { sessionId: session.id, accessToken, refreshToken };
}

/**
 * Reads refresh cookie name for logout/refresh endpoints.
 */
export async function getRefreshCookieValue(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(REFRESH_COOKIE_NAME)?.value;
}
