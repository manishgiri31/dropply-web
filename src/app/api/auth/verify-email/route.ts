import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { verifyOtpCode } from "@/lib/notify/otp";

const schema = z.object({
  email: z.string().email(),
  code: z.string().length(6),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Valid email and 6-digit code required" }, { status: 400 });
    }

    const res = await verifyOtpCode({
      target: parsed.data.email,
      channel: "EMAIL",
      purpose: "REGISTER",
      code: parsed.data.code,
    });
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }

    await prisma.user.update({
      where: { email: parsed.data.email.trim().toLowerCase() },
      data: { emailVerified: new Date(), emailVerifiedAt: new Date() },
    });

    return NextResponse.json({ ok: true, verified: true });
  } catch (err) {
    console.error("Verify email error:", err);
    return NextResponse.json({ error: "Email verification failed" }, { status: 500 });
  }
}
