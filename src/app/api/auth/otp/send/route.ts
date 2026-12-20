import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { issueOtp, normalizeOtpTarget, type OtpChannel, type OtpPurpose } from "@/lib/notify/otp";
import { enforceRateLimit } from "@/lib/auth/rate-limit";

const sendOtpSchema = z.object({
  target: z.string().min(3),
  channel: z.enum(["mobile", "email", "MOBILE", "EMAIL"]),
  purpose: z.enum(["register", "login", "reset", "REGISTER", "LOGIN", "RESET"]).default("LOGIN"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = sendOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid mobile number or email address." },
        { status: 400 }
      );
    }

    const channel = parsed.data.channel.toUpperCase() as OtpChannel;
    const purpose = parsed.data.purpose.toUpperCase() as OtpPurpose;
    const normalizedTarget = normalizeOtpTarget(parsed.data.target, channel);

    if (channel === "MOBILE" && !/^[6-9]\d{9}$/.test(normalizedTarget)) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit Indian mobile number." },
        { status: 400 }
      );
    }

    if (channel === "EMAIL" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedTarget)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const limited = await enforceRateLimit(req, "OTP_SEND", `${channel}:${normalizedTarget}`);
    if (limited) return limited;

    const result = await issueOtp({ target: normalizedTarget, channel, purpose });

    return NextResponse.json({
      ok: true,
      channel: channel.toLowerCase(),
      target: result.target,
      expiresAt: result.expiresAt,
      ttlMinutes: result.ttlMinutes,
      message:
        channel === "EMAIL"
          ? "Verification code sent to your email."
          : "Verification code sent via SMS.",
    });
  } catch (err) {
    console.error("[Auth] Send OTP error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json(
      { error: "Unable to send verification code right now." },
      { status: 500 }
    );
  }
}
