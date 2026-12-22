import { NextRequest, NextResponse } from "next/server";
import { SignJWT } from "jose";

const FALLBACK_APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://dropply.in";

function getRequestOrigin(req: NextRequest): string {
  const fwdHost = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const fwdProto = req.headers.get("x-forwarded-proto") || (fwdHost?.includes("localhost") ? "http" : "https");
  if (fwdHost) return `${fwdProto}://${fwdHost}`;
  return req.nextUrl.origin || FALLBACK_APP_URL;
}

export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/login?google_error=not_configured", req.url));
  }

  const secret = process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) {
    return NextResponse.redirect(new URL("/login?google_error=server_config", req.url));
  }

  const next = req.nextUrl.searchParams.get("next") || "";
  const roleParam = req.nextUrl.searchParams.get("role") === "SUPPLIER" ? "SUPPLIER" : "BUYER";
  const nonce = crypto.randomUUID();

  const stateJwt = await new SignJWT({ nonce, next, role: roleParam })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(new TextEncoder().encode(secret));

  const origin = getRequestOrigin(req);
  const redirectUri = `${origin}/api/auth/google/callback`;
  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("prompt", "select_account");
  authUrl.searchParams.set("state", nonce);

  const res = NextResponse.redirect(authUrl.toString());
  res.cookies.set("dropply_google_state", stateJwt, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return res;
}
