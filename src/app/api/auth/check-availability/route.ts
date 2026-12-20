import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit } from "@/lib/auth/rate-limit";
import { normalizeIndianMobile10 } from "@/lib/auth/redirect";

export async function POST(req: NextRequest) {
  const limited = await enforceRateLimit(req, "PUBLIC_API");
  if (limited) return limited;

  try {
    const body = (await req.json()) as { email?: string; mobile?: string };
    const email = body.email?.trim().toLowerCase();
    const mobile = body.mobile ? normalizeIndianMobile10(body.mobile) : "";

    let emailExists = false;
    let mobileExists = false;

    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      const hit = await prisma.user.findUnique({ where: { email }, select: { id: true } });
      emailExists = Boolean(hit);
    }

    if (mobile && /^[6-9]\d{9}$/.test(mobile)) {
      const hit = await prisma.user.findFirst({
        where: { OR: [{ mobile }, { mobile: `+91${mobile}` }] },
        select: { id: true },
      });
      mobileExists = Boolean(hit);
    }

    return NextResponse.json({ emailExists, mobileExists });
  } catch {
    return NextResponse.json({ emailExists: false, mobileExists: false });
  }
}
