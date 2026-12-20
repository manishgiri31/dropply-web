import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

const schema = z.object({
  schemeId: z.string().nullable(),
});

export async function POST(req: NextRequest) {
  const guard = await requireAuth(["BUYER"]);
  if (!guard.ok) return guard.response;

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid schemeId" }, { status: 400 });
  }

  const buyer = await prisma.buyer.findUnique({ where: { userId: guard.auth.userId } });
  if (!buyer) return NextResponse.json({ error: "Buyer not found" }, { status: 404 });

  const cart = await prisma.cart.upsert({
    where: { buyerId: buyer.id },
    update: { schemeId: parsed.data.schemeId },
    create: { buyerId: buyer.id, schemeId: parsed.data.schemeId },
  });

  return NextResponse.json({ ok: true, cart });
}
