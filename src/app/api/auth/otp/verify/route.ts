import { NextRequest, NextResponse } from "next/server";
import { SignJWT } from "jose";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  normalizeOtpTarget,
  verifyOtpCode,
  type OtpChannel,
  type OtpPurpose,
} from "@/lib/notify/otp";
import { createUserSessionTokens, getAuthSession } from "@/lib/auth/rbac";
import { setAuthCookies } from "@/lib/auth/cookies";
import {
  ACCESS_COOKIE_NAME,
  ACCESS_TOKEN_TTL_SECONDS,
  signAccessToken,
} from "@/lib/auth/jwt";
import { enforceRateLimit } from "@/lib/auth/rate-limit";
import { resolveRoleRedirect } from "@/lib/auth/redirect";

const verifyOtpSchema = z.object({
  target: z.string().min(3),
  channel: z.enum(["mobile", "email", "MOBILE", "EMAIL"]),
  purpose: z.enum(["register", "login", "reset", "REGISTER", "LOGIN", "RESET"]).default("REGISTER"),
  code: z.string().regex(/^\d{6}$/, "Please enter the 6-digit code."),
  next: z.string().optional(),
});

async function mintOnboardingToken(mobile: string): Promise<string> {
  const secret = process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("JWT_SECRET must be configured");
  return new SignJWT({ mobile, type: "otp_onboarding" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(new TextEncoder().encode(secret));
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = verifyOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid 6-digit verification code." },
        { status: 400 }
      );
    }

    const channel = parsed.data.channel.toUpperCase() as OtpChannel;
    const purpose = parsed.data.purpose.toUpperCase() as OtpPurpose;
    const normalizedTarget = normalizeOtpTarget(parsed.data.target, channel);

    const limited = await enforceRateLimit(
      req,
      "OTP_VERIFY",
      `${channel}:${normalizedTarget}`
    );
    if (limited) return limited;

    const result = await verifyOtpCode({
      target: normalizedTarget,
      channel,
      purpose,
      code: parsed.data.code,
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.error,
          expired: result.expired ?? false,
          maxAttempts: result.maxAttempts ?? false,
          remainingAttempts: result.remainingAttempts,
        },
        { status: 400 }
      );
    }

    const user = await prisma.user.findFirst({
      where:
        channel === "EMAIL"
          ? { email: normalizedTarget }
          : {
              OR: [
                { mobile: normalizedTarget },
                { mobile: `+91${normalizedTarget}` },
                { mobile: `91${normalizedTarget}` },
              ],
            },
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

    // Passwordless LOGIN for a NEW mobile number → allow 1-step Buyer/Supplier role setup
    if (purpose === "LOGIN" && !user) {
      if (channel === "MOBILE") {
        const verifiedToken = await mintOnboardingToken(normalizedTarget);
        return NextResponse.json({
          ok: true,
          verified: true,
          isNewUser: true,
          mobile: normalizedTarget,
          verifiedToken,
        });
      }
      return NextResponse.json(
        { error: "No account found with this email. Please register first." },
        { status: 404 }
      );
    }

    if (user) {
      const updatedUser = await prisma.user.update({
        where: { id: user.id },
        data:
          channel === "EMAIL"
            ? { emailVerified: new Date(), emailVerifiedAt: new Date() }
            : { mobileVerified: true, mobileVerifiedAt: new Date() },
      });

      const verified = Boolean(
        updatedUser.mobileVerified ||
          updatedUser.emailVerified ||
          updatedUser.role === "ADMIN" ||
          updatedUser.role === "SUPER_ADMIN"
      );

      const redirectTo = resolveRoleRedirect({
        role: user.role,
        next: parsed.data.next,
        buyerStatus: user.buyerProfile?.status,
        supplierStatus: user.supplierProfile?.status,
        supplierOnboardingComplete:
          user.role === "SUPPLIER"
            ? Boolean(user.supplierProfile?.warehouses?.length)
            : true,
      });

      // Passwordless LOGIN for existing user → create fresh DB session & cookies
      if (purpose === "LOGIN") {
        if (!user.isActive) {
          return NextResponse.json(
            { error: "Your account has been deactivated. Contact support." },
            { status: 403 }
          );
        }

        const tokens = await createUserSessionTokens({
          userId: user.id,
          role: user.role,
          verified: true,
          userAgent: req.headers.get("user-agent"),
          ipAddress:
            req.headers.get("cf-connecting-ip") ??
            req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
            null,
        });

        await prisma.user.update({
          where: { id: user.id },
          data: { lastLogin: new Date() },
        });

        const response = NextResponse.json({
          ok: true,
          verified: true,
          isNewUser: false,
          role: user.role,
          redirectTo,
          user: {
            id: user.id,
            email: user.email,
            mobile: user.mobile,
            role: user.role,
            verified: true,
          },
        });
        return setAuthCookies(response, tokens.accessToken, tokens.refreshToken);
      }

      const response = NextResponse.json({
        ok: true,
        verified: true,
        role: user.role,
        redirectTo,
        mobileVerified: updatedUser.mobileVerified,
        emailVerified: Boolean(updatedUser.emailVerified),
      });

      const auth = await getAuthSession();
      if (auth && auth.userId === user.id) {
        const newAccess = await signAccessToken({
          sub: auth.userId,
          sid: auth.sessionId,
          role: auth.role,
          verified,
        });
        response.cookies.set(ACCESS_COOKIE_NAME, newAccess, {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: ACCESS_TOKEN_TTL_SECONDS,
        });
      }

      return response;
    }

    return NextResponse.json({ ok: true, verified: true });
  } catch (err) {
    console.error("[Auth] Verify OTP error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json(
      { error: "Verification failed. Please try again." },
      { status: 500 }
    );
  }
}
