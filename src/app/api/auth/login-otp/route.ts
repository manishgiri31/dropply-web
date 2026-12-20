import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { verifyOtpCode } from "@/lib/notify/otp";
import { createUserSessionTokens } from "@/lib/auth/rbac";
import { setAuthCookies } from "@/lib/auth/cookies";
import { enforceRateLimit } from "@/lib/auth/rate-limit";

const schema = z.object({
  target: z.string().min(3),
  channel: z.enum(["MOBILE", "EMAIL"]).default("MOBILE"),
  code: z.string().length(6),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Target and 6-digit OTP required" }, { status: 400 });
    }

    const limited = await enforceRateLimit(req, "LOGIN", parsed.data.target);
    if (limited) return limited;

    const otpRes = await verifyOtpCode({
      target: parsed.data.target,
      channel: parsed.data.channel,
      purpose: "LOGIN",
      code: parsed.data.code,
    });
    if (!otpRes.ok) {
      return NextResponse.json({ error: otpRes.error }, { status: 401 });
    }

    const user = await prisma.user.findFirst({
      where:
        parsed.data.channel === "EMAIL"
          ? { email: parsed.data.target.trim().toLowerCase() }
          : { mobile: parsed.data.target.trim() },
    });

    if (!user || !user.isActive) {
      return NextResponse.json({ error: "Account inactive or not found" }, { status: 403 });
    }

    const { accessToken, refreshToken } = await createUserSessionTokens({
      userId: user.id,
      role: user.role,
      verified: Boolean(user.mobileVerified || user.emailVerified),
      userAgent: req.headers.get("user-agent"),
      ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null,
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    const res = NextResponse.json({
      ok: true,
      user: { id: user.id, email: user.email, role: user.role },
    });
    return setAuthCookies(res, accessToken, refreshToken);
  } catch (err) {
    console.error("Login OTP error:", err);
    return NextResponse.json({ error: "OTP login failed" }, { status: 500 });
  }
}
