import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/rbac";
import { issueOtp } from "@/lib/notify/otp";

export async function POST() {
  const guard = await requireAuth();
  if (!guard.ok) return guard.response;

  const result = await issueOtp({
    target: guard.auth.email,
    channel: "EMAIL",
    purpose: "REGISTER",
  });

  return NextResponse.json({ ok: true, expiresAt: result.expiresAt });
}
