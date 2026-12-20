import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

const leadSchema = z.object({
  companyName: z.string().min(2),
  ownerName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(10),
  city: z.string().min(2),
  state: z.string().min(2),
  source: z
    .enum([
      "WEBSITE",
      "REFERRAL",
      "TRADE_SHOW",
      "COLD_CALL",
      "SOCIAL_MEDIA",
      "WHATSAPP",
      "WALK_IN",
      "ADVERTISEMENT",
      "OTHER",
    ])
    .default("WEBSITE"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
  estimatedValue: z.number().nonnegative().optional(),
});

export async function GET() {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN", "SALES"]);
  if (!guard.ok) return guard.response;

  const leads = await prisma.lead.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { activities: true, notes: true } },
    },
  });
  return NextResponse.json({ leads });
}

export async function POST(req: NextRequest) {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN", "SALES"]);
  if (!guard.ok) return guard.response;

  const body = await req.json();
  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid CRM lead payload" }, { status: 400 });
  }

  const count = await prisma.lead.count();
  const leadNumber = `DRP-LD-${String(count + 1001)}`;

  const lead = await prisma.lead.create({
    data: {
      leadNumber,
      ...parsed.data,
      assignedToId: guard.auth.userId,
    },
  });

  return NextResponse.json({ ok: true, lead }, { status: 201 });
}
