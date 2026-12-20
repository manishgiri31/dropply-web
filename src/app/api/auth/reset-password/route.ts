import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { normalizeOtpTarget, verifyOtpCode, type OtpChannel } from "@/lib/notify/otp";
import { enforceRateLimit } from "@/lib/auth/rate-limit";

const schema = z.object({
  identifier: z.string().min(3),
  channel: z.enum(["EMAIL", "MOBILE", "email", "mobile"]).optional(),
  code: z.string().regex(/^\d{6}$/, "Please enter the 6-digit code."),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .regex(/\d/, "Password must include at least 1 number."),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      const firstErr = Object.values(parsed.error.flatten().fieldErrors)[0]?.[0];
      return NextResponse.json(
        { error: firstErr || "Valid OTP and password (min 8 chars, 1 number) required." },
        { status: 400 }
      );
    }

    const raw = parsed.data.identifier.trim();
    const channel: OtpChannel = parsed.data.channel
      ? (parsed.data.channel.toUpperCase() as OtpChannel)
      : raw.includes("@")
        ? "EMAIL"
        : "MOBILE";
    const normalized = normalizeOtpTarget(raw, channel);

    const limited = await enforceRateLimit(req, "OTP_VERIFY", `RESET:${normalized}`);
    if (limited) return limited;

    const otpCheck = await verifyOtpCode({
      target: normalized,
      channel,
      purpose: "RESET",
      code: parsed.data.code,
    });

    if (!otpCheck.ok) {
      return NextResponse.json(
        {
          error: otpCheck.error,
          expired: otpCheck.expired ?? false,
          remainingAttempts: otpCheck.remainingAttempts,
        },
        { status: 400 }
      );
    }

    const user = await prisma.user.findFirst({
      where:
        channel === "EMAIL"
          ? { email: normalized }
          : {
              OR: [
                { mobile: normalized },
                { mobile: `+91${normalized}` },
                { mobile: `91${normalized}` },
              ],
            },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid or expired reset code." },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash,
          failedLoginAttempts: 0,
          accountLockedUntil: null,
        },
      }),
      // Revoke ALL existing refresh sessions for security
      prisma.userSession.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date(), isActive: false },
      }),
    ]);

    return NextResponse.json({
      ok: true,
      message: "Password updated successfully. Please sign in with your new password.",
    });
  } catch (err) {
    console.error("[Auth] Reset password error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Failed to reset password." }, { status: 500 });
  }
}
