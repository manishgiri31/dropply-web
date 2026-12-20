import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createUserSessionTokens } from "@/lib/auth/rbac";
import { setAuthCookies } from "@/lib/auth/cookies";
import { enforceRateLimit } from "@/lib/auth/rate-limit";
import { normalizeIndianMobile10, resolveRoleRedirect } from "@/lib/auth/redirect";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 30;

const loginSchema = z.object({
  identifier: z.string().min(3),
  password: z.string().min(1),
  next: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email or mobile number and password." },
        { status: 400 }
      );
    }

    const rawId = parsed.data.identifier.trim();
    const isEmail = rawId.includes("@");
    const identifier = isEmail ? rawId.toLowerCase() : normalizeIndianMobile10(rawId);

    const limited = await enforceRateLimit(req, "LOGIN", identifier);
    if (limited) return limited;

    const user = await prisma.user.findFirst({
      where: isEmail
        ? { email: identifier }
        : {
            OR: [
              { mobile: identifier },
              { mobile: `+91${identifier}` },
              { mobile: `91${identifier}` },
            ],
          },
      include: {
        buyerProfile: { select: { id: true, firmName: true, status: true } },
        supplierProfile: {
          select: {
            id: true,
            firmName: true,
            supplierCode: true,
            status: true,
            warehouses: { select: { id: true }, take: 1 },
          },
        },
      },
    });

    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: "Incorrect email or password." },
        { status: 401 }
      );
    }

    if (user.accountLockedUntil && user.accountLockedUntil > new Date()) {
      const minutesLeft = Math.max(
        1,
        Math.ceil((user.accountLockedUntil.getTime() - Date.now()) / 60000)
      );
      return NextResponse.json(
        {
          error: `Account temporarily locked. Please try again in ${minutesLeft} minute(s) or reset your password.`,
        },
        { status: 423 }
      );
    }

    const validPassword = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!validPassword) {
      const nextAttempts = user.failedLoginAttempts + 1;
      const shouldLock = nextAttempts >= MAX_FAILED_ATTEMPTS;

      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: shouldLock ? 0 : nextAttempts,
          accountLockedUntil: shouldLock
            ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000)
            : null,
        },
      });

      return NextResponse.json(
        {
          error: shouldLock
            ? "Account locked for 30 minutes after 5 failed attempts. Use Forgot Password to regain access."
            : "Incorrect email or password.",
        },
        { status: shouldLock ? 423 : 401 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 0,
        accountLockedUntil: null,
        lastLogin: new Date(),
      },
    });

    const verified = Boolean(
      user.mobileVerified ||
        user.emailVerified ||
        user.role === "ADMIN" ||
        user.role === "SUPER_ADMIN" ||
        user.role === "STAFF"
    );

    const tokens = await createUserSessionTokens({
      userId: user.id,
      role: user.role,
      verified,
      userAgent: req.headers.get("user-agent"),
      ipAddress:
        req.headers.get("cf-connecting-ip") ??
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
        null,
    });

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

    const response = NextResponse.json({
      ok: true,
      redirectTo,
      user: {
        id: user.id,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        verified,
        buyerProfile: user.buyerProfile,
        supplierProfile: user.supplierProfile,
      },
    });

    return setAuthCookies(response, tokens.accessToken, tokens.refreshToken);
  } catch (err) {
    console.error("[Auth] Login error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Sign in failed. Please try again." }, { status: 500 });
  }
}
