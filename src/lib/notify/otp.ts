import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { baseEmailTemplate, sendEmail } from "@/lib/email";
import { sendOTP } from "@/lib/sms";

export type OtpChannel = "MOBILE" | "EMAIL";
export type OtpPurpose = "REGISTER" | "LOGIN" | "RESET";

const SMS_TTL_MINUTES = 10;
const EMAIL_TTL_MINUTES = 15;
const OTP_MAX_ATTEMPTS = 5;

function getOtpSecret(): string {
  return (
    process.env.JWT_SECRET?.trim() ||
    process.env.ENCRYPTION_KEY?.trim() ||
    process.env.NEXTAUTH_SECRET?.trim() ||
    "dropply-dev-otp-secret"
  );
}

/** HMAC-SHA256 hash of target + purpose + code (never store plaintext OTPs). */
function hashOtpCode(target: string, purpose: OtpPurpose, code: string): string {
  return crypto
    .createHmac("sha256", getOtpSecret())
    .update(`${purpose}:${target.trim().toLowerCase()}:${code}`, "utf8")
    .digest("hex");
}

function timingSafeHexEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function generateSixDigitCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function normalizeOtpTarget(target: string, channel: OtpChannel): string {
  const trimmed = target.trim();
  if (channel === "EMAIL") return trimmed.toLowerCase();
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits.slice(-10);
}

async function deliverEmailOtp(email: string, code: string, purpose: OtpPurpose) {
  const heading =
    purpose === "LOGIN"
      ? "Your Sign-In Code"
      : purpose === "RESET"
        ? "Reset Your Password"
        : "Verify Your Email";

  const html = baseEmailTemplate(
    `${heading} — ${code}`,
    `<h2 style="margin:0 0 12px;font-size:20px;font-weight:600;color:#1d1d1f;letter-spacing:-0.015em;">${heading}</h2>
     <p style="margin:0 0 18px;font-size:15px;line-height:1.45;color:#333333;">Enter this 6-digit verification code on Dropply to continue. This code expires in ${EMAIL_TTL_MINUTES} minutes.</p>
     <div style="display:inline-block;padding:14px 24px;background:#f5f5f7;border:1px solid #e0e0e0;border-radius:8px;font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:28px;font-weight:600;letter-spacing:8px;color:#1d1d1f;">${code}</div>
     <p style="margin:20px 0 0;font-size:12px;color:#6e6e73;">If you did not request this code, you can safely ignore this email. Never share your OTP with anyone.</p>`
  );

  try {
    const res = await sendEmail({
      to: email,
      subject: `${code} is your Dropply verification code`,
      html,
    });
    if (res.skipped && process.env.NODE_ENV !== "production") {
      console.info(
        `[OTP:EMAIL:DEV] target=${email} purpose=${purpose} code=${code}`
      );
    }
  } catch (err) {
    console.error("[OTP] Email delivery failed:", err instanceof Error ? err.message : "unknown");
  }
}

async function deliverMobileOtp(
  mobile: string,
  code: string,
  purpose: OtpPurpose
) {
  const result = await sendOTP(mobile, code);
  if (!result.success && process.env.NODE_ENV !== "production") {
    console.warn(
      `[OTP:SMS:DEV_FAILED] target=${mobile} purpose=${purpose} reason=${result.error || "unknown"}`
    );
  }
}

export async function issueOtp(params: {
  target: string;
  channel: OtpChannel;
  purpose: OtpPurpose;
}) {
  const normalizedTarget = normalizeOtpTarget(params.target, params.channel);
  const ttlMinutes = params.channel === "EMAIL" ? EMAIL_TTL_MINUTES : SMS_TTL_MINUTES;
  const code = generateSixDigitCode();
  const codeHash = hashOtpCode(normalizedTarget, params.purpose, code);
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

  await prisma.otpVerification.updateMany({
    where: {
      target: normalizedTarget,
      channel: params.channel,
      purpose: params.purpose,
      consumedAt: null,
    },
    data: { consumedAt: new Date() },
  });

  await prisma.otpVerification.create({
    data: {
      target: normalizedTarget,
      channel: params.channel,
      purpose: params.purpose,
      codeHash,
      expiresAt,
    },
  });

  if (params.channel === "EMAIL") {
    await deliverEmailOtp(normalizedTarget, code, params.purpose);
  } else {
    await deliverMobileOtp(normalizedTarget, code, params.purpose);
  }

  return { target: normalizedTarget, expiresAt, ttlMinutes };
}

export type VerifyOtpResult =
  | { ok: true; target: string }
  | {
      ok: false;
      error: string;
      expired?: boolean;
      maxAttempts?: boolean;
      remainingAttempts?: number;
    };

export async function verifyOtpCode(params: {
  target: string;
  channel: OtpChannel;
  purpose: OtpPurpose;
  code: string;
}): Promise<VerifyOtpResult> {
  const normalizedTarget = normalizeOtpTarget(params.target, params.channel);
  const record = await prisma.otpVerification.findFirst({
    where: {
      target: normalizedTarget,
      channel: params.channel,
      purpose: params.purpose,
      consumedAt: null,
    },
    orderBy: { createdAt: "desc" },
  });

  if (!record) {
    return {
      ok: false,
      expired: true,
      error: "No active code found. Please request a new code.",
    };
  }

  if (record.expiresAt <= new Date()) {
    await prisma.otpVerification.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    });
    return {
      ok: false,
      expired: true,
      error: "This code has expired. Request a new code.",
    };
  }

  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    await prisma.otpVerification.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    });
    return {
      ok: false,
      maxAttempts: true,
      remainingAttempts: 0,
      error: "Too many incorrect attempts. Request a new code.",
    };
  }

  const submittedHash = hashOtpCode(
    normalizedTarget,
    params.purpose,
    params.code.trim()
  );

  if (!timingSafeHexEquals(submittedHash, record.codeHash)) {
    const nextAttempts = record.attempts + 1;
    const exhausted = nextAttempts >= OTP_MAX_ATTEMPTS;
    await prisma.otpVerification.update({
      where: { id: record.id },
      data: {
        attempts: nextAttempts,
        ...(exhausted ? { consumedAt: new Date() } : {}),
      },
    });
    const remaining = Math.max(0, OTP_MAX_ATTEMPTS - nextAttempts);
    return {
      ok: false,
      maxAttempts: exhausted,
      remainingAttempts: remaining,
      error: exhausted
        ? "Too many incorrect attempts. Please send a new code."
        : `Invalid code. ${remaining} ${remaining === 1 ? "attempt" : "attempts"} remaining.`,
    };
  }

  // Atomic single-use consumption
  const consumed = await prisma.otpVerification.updateMany({
    where: { id: record.id, consumedAt: null },
    data: { consumedAt: new Date() },
  });

  if (consumed.count === 0) {
    return {
      ok: false,
      expired: true,
      error: "This code has already been used. Please request a new code.",
    };
  }

  return { ok: true, target: normalizedTarget };
}
