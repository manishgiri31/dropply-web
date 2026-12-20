import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { issueOtp, normalizeOtpTarget, type OtpChannel } from "@/lib/notify/otp";
import { enforceRateLimit } from "@/lib/auth/rate-limit";

const schema = z.object({
  identifier: z.string().min(3),
  channel: z.enum(["EMAIL", "MOBILE", "email", "mobile"]).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email address or mobile number." },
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

    const limited = await enforceRateLimit(req, "OTP_SEND", `RESET:${normalized}`);
    if (limited) return limited;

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

    if (user && user.isActive) {
      await issueOtp({
        target: channel === "EMAIL" ? user.email : normalized,
        channel,
        purpose: "RESET",
      });
    }

    // Enumeration-safe neutral message always
    return NextResponse.json({
      ok: true,
      channel: channel.toLowerCase(),
      target: normalized,
      message: "If an account exists, we've sent a verification code.",
    });
  } catch (err) {
    console.error("[Auth] Forgot password error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json(
      { error: "Unable to process password reset right now." },
      { status: 500 }
    );
  }
}
