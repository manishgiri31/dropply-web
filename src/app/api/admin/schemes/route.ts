import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

const schemeSchema = z.object({
  name: z.string().min(3),
  code: z.string().min(3),
  benefitPercent: z.number().min(1).max(50).default(18),
  minOrderValue: z.number().nonnegative(),
  maxBenefitValue: z.number().positive().nullable().optional(),
  startsAt: z.string(),
  endsAt: z.string(),
});

export async function GET() {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const schemes = await prisma.scheme.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { redemptions: true } } },
  });
  return NextResponse.json({ schemes });
}

export async function POST(req: NextRequest) {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const body = await req.json();
  const parsed = schemeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid scheme payload" }, { status: 400 });
  }

  const scheme = await prisma.scheme.create({
    data: {
      name: parsed.data.name,
      code: parsed.data.code.toUpperCase(),
      benefitPercent: parsed.data.benefitPercent,
      minOrderValue: parsed.data.minOrderValue,
      maxBenefitValue: parsed.data.maxBenefitValue ?? null,
      startsAt: new Date(parsed.data.startsAt),
      endsAt: new Date(parsed.data.endsAt),
    },
  });

  return NextResponse.json({ ok: true, scheme }, { status: 201 });
}
