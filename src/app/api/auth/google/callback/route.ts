import { NextRequest, NextResponse } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";
import { createUserSessionTokens } from "@/lib/auth/rbac";
import { setAuthCookies } from "@/lib/auth/cookies";
import { resolveRoleRedirect } from "@/lib/auth/redirect";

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
  const secret = process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET;

  if (!clientId || !clientSecret || !secret) {
    return NextResponse.redirect(new URL("/login?google_error=not_configured", req.url));
  }

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const stateCookie = req.cookies.get("dropply_google_state")?.value;

  if (!code || !state || !stateCookie) {
    return NextResponse.redirect(new URL("/login?google_error=invalid_state", req.url));
  }

  let nextPath = "";
  let defaultRole: "BUYER" | "SUPPLIER" = "BUYER";

  try {
    const { payload } = await jwtVerify(
      stateCookie,
      new TextEncoder().encode(secret)
    );
    if (payload.nonce !== state) {
      return NextResponse.redirect(new URL("/login?google_error=invalid_state", req.url));
    }
    nextPath = typeof payload.next === "string" ? payload.next : "";
    if (payload.role === "SUPPLIER") defaultRole = "SUPPLIER";
  } catch {
    return NextResponse.redirect(new URL("/login?google_error=expired_state", req.url));
  }

  const origin = getRequestOrigin(req);

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL("/login?google_error=token_exchange", req.url));
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return NextResponse.redirect(new URL("/login?google_error=token_missing", req.url));
    }

    const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    if (!profileRes.ok) {
      return NextResponse.redirect(new URL("/login?google_error=profile_fetch", req.url));
    }

    const profile = (await profileRes.json()) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
      sub?: string;
    };

    if (!profile.email || !profile.email_verified) {
      return NextResponse.redirect(new URL("/login?google_error=unverified_email", req.url));
    }

    const email = profile.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({
      where: { email },
      include: {
        buyerProfile: { select: { id: true, status: true } },
        supplierProfile: {
          select: {
            id: true,
            status: true,
            warehouses: { select: { id: true }, take: 1 },
          },
        },
      },
    });

    if (existing && !existing.isActive) {
      return NextResponse.redirect(new URL("/login?google_error=account_disabled", req.url));
    }

    // If user already exists AND has verified their phone, sign them in immediately
    if (existing && existing.mobileVerified) {
      await prisma.user.update({
        where: { id: existing.id },
        data: {
          emailVerified: existing.emailVerified ?? new Date(),
          lastLogin: new Date(),
        },
      });

      const tokens = await createUserSessionTokens({
        userId: existing.id,
        role: existing.role,
        verified: true,
        userAgent: req.headers.get("user-agent"),
        ipAddress:
          req.headers.get("cf-connecting-ip") ??
          req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
          null,
      });

      const redirectTo = resolveRoleRedirect({
        role: existing.role,
        next: nextPath || null,
        buyerStatus: existing.buyerProfile?.status,
        supplierStatus: existing.supplierProfile?.status,
        supplierOnboardingComplete:
          existing.role === "SUPPLIER"
            ? Boolean(existing.supplierProfile?.warehouses?.length)
            : true,
      });

      const res = NextResponse.redirect(new URL(redirectTo, origin));
      res.cookies.delete("dropply_google_state");
      return setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
    }

    // New user OR existing user without verified mobile -> require phone OTP verification
    const pendingToken = await new SignJWT({
      type: "google_onboarding",
      email,
      name: profile.name || email.split("@")[0],
      userId: existing?.id ?? null,
      role: existing?.role ?? defaultRole,
      next: nextPath,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("15m")
      .sign(new TextEncoder().encode(secret));

    const verifyUrl = new URL("/verify-mobile", origin);
    verifyUrl.searchParams.set("google", "1");
    if (!existing) verifyUrl.searchParams.set("new", "1");

    const res = NextResponse.redirect(verifyUrl.toString());
    res.cookies.delete("dropply_google_state");
    res.cookies.set("dropply_google_pending", pendingToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 900,
    });
    return res;
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    return NextResponse.redirect(new URL("/login?google_error=callback_failed", req.url));
  }
}
