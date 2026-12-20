import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

const grnSchema = z.object({
  purchaseOrderId: z.string().min(1),
  qualityStatus: z.string().default("ACCEPTED"),
  notes: z.string().optional(),
  items: z
    .array(
      z.object({
        description: z.string().min(2),
        orderedQuantity: z.number().int().min(1),
        receivedQuantity: z.number().int().min(0),
        acceptedQuantity: z.number().int().min(0),
        rejectedQuantity: z.number().int().min(0).default(0),
      })
    )
    .min(1),
});

export async function GET() {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const grns = await prisma.goodsReceivedNote.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      purchaseOrder: { select: { poNumber: true, supplier: { select: { firmName: true } } } },
      items: true,
    },
  });
  return NextResponse.json({ grns });
}

export async function POST(req: NextRequest) {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const body = await req.json();
  const parsed = grnSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid GRN payload" }, { status: 400 });
  }

  const count = await prisma.goodsReceivedNote.count();
  const grnNumber = `DRP-GRN-${String(count + 101)}`;

  const grn = await prisma.$transaction(async (tx) => {
    const created = await tx.goodsReceivedNote.create({
      data: {
        grnNumber,
        purchaseOrderId: parsed.data.purchaseOrderId,
        receivedById: guard.auth.userId,
        receivedByName: guard.auth.email,
        receivedAt: new Date(),
        qualityStatus: parsed.data.qualityStatus,
        notes: parsed.data.notes,
        items: { create: parsed.data.items },
      },
      include: { items: true },
    });

    await tx.purchaseOrder.update({
      where: { id: parsed.data.purchaseOrderId },
      data: { status: "FULLY_RECEIVED" },
    });

    return created;
  });

  return NextResponse.json({ ok: true, grn }, { status: 201 });
}
