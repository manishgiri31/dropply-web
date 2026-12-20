import { SignJWT, jwtVerify } from "jose";

export type JwtRole =
  | "BUYER"
  | "SUPPLIER"
  | "ADMIN"
  | "SUPER_ADMIN"
  | "STAFF"
  | "SALES"
  | "SUPPORT"
  | "PRODUCTION"
  | "DISPATCH"
  | "ACCOUNTS"
  | "MARKETING";

export interface AccessTokenPayload {
  sub: string;
  sid: string;
  role: JwtRole;
  verified: boolean;
  type: "access";
}

export interface RefreshTokenPayload {
  sub: string;
  sid: string;
  jti: string;
  type: "refresh";
}

export const ACCESS_COOKIE_NAME = "drp_access";
export const REFRESH_COOKIE_NAME = "drp_refresh";

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60; // 15 minutes
export const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days

function getAccessSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("JWT_SECRET or NEXTAUTH_SECRET must be configured (at least 16 characters)");
  }
  return new TextEncoder().encode(secret);
}

function getRefreshSecret(): Uint8Array {
  const secret =
    process.env.JWT_REFRESH_SECRET ||
    process.env.JWT_SECRET ||
    process.env.NEXTAUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("JWT_REFRESH_SECRET, JWT_SECRET, or NEXTAUTH_SECRET must be configured");
  }
  return new TextEncoder().encode(secret);
}

export async function signAccessToken(
  payload: Omit<AccessTokenPayload, "type">
): Promise<string> {
  return new SignJWT({
    sid: payload.sid,
    role: payload.role,
    verified: payload.verified,
    type: "access",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(getAccessSecret());
}

export async function signRefreshToken(
  payload: Omit<RefreshTokenPayload, "type" | "jti">
): Promise<{ token: string; jti: string }> {
  const jti = globalThis.crypto.randomUUID();
  const token = await new SignJWT({
    sid: payload.sid,
    jti,
    type: "refresh",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${REFRESH_TOKEN_TTL_SECONDS}s`)
    .sign(getRefreshSecret());

  return { token, jti };
}

export async function verifyAccessToken(
  token: string
): Promise<AccessTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getAccessSecret(), {
      algorithms: ["HS256"],
    });
    if (
      payload.type !== "access" ||
      typeof payload.sub !== "string" ||
      typeof payload.sid !== "string" ||
      typeof payload.role !== "string"
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      sid: payload.sid,
      role: payload.role as JwtRole,
      verified: Boolean(payload.verified),
      type: "access",
    };
  } catch {
    return null;
  }
}

export async function verifyRefreshToken(
  token: string
): Promise<RefreshTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getRefreshSecret(), {
      algorithms: ["HS256"],
    });
    if (
      payload.type !== "refresh" ||
      typeof payload.sub !== "string" ||
      typeof payload.sid !== "string" ||
      typeof payload.jti !== "string"
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      sid: payload.sid,
      jti: payload.jti,
      type: "refresh",
    };
  } catch {
    return null;
  }
}
