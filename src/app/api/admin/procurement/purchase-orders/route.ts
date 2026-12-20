import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import { roundToPaise } from "@/lib/pricing/round";

const poSchema = z.object({
  supplierId: z.string().min(1),
  deliveryDate: z.string(),
  deliveryAddress: z.string().min(5),
  items: z
    .array(
      z.object({
        description: z.string().min(2),
        quantity: z.number().int().min(1),
        unit: z.string().default("BOX"),
        unitPrice: z.number().positive(),
        gstRate: z.number().default(18),
      })
    )
    .min(1),
});

export async function GET() {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const purchaseOrders = await prisma.purchaseOrder.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      supplier: { select: { firmName: true, supplierCode: true } },
      items: true,
    },
  });
  return NextResponse.json({ purchaseOrders });
}

export async function POST(req: NextRequest) {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const body = await req.json();
  const parsed = poSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid Purchase Order fields" }, { status: 400 });
  }

  let subtotal = 0;
  let taxAmount = 0;
  const computedItems = parsed.data.items.map((it) => {
    const lineSub = roundToPaise(it.unitPrice * it.quantity);
    const lineGst = roundToPaise((lineSub * it.gstRate) / 100);
    const total = roundToPaise(lineSub + lineGst);
    subtotal = roundToPaise(subtotal + lineSub);
    taxAmount = roundToPaise(taxAmount + lineGst);
    return { ...it, gstAmount: lineGst, total };
  });

  const count = await prisma.purchaseOrder.count();
  const poNumber = `DRP-PO-${String(count + 1001)}`;

  const po = await prisma.purchaseOrder.create({
    data: {
      poNumber,
      supplierId: parsed.data.supplierId,
      createdById: guard.auth.userId,
      status: "SENT",
      deliveryDate: new Date(parsed.data.deliveryDate),
      deliveryAddress: parsed.data.deliveryAddress,
      subtotal,
      taxAmount,
      grandTotal: roundToPaise(subtotal + taxAmount),
      items: { create: computedItems },
    },
    include: { items: true },
  });

  return NextResponse.json({ ok: true, purchaseOrder: po }, { status: 201 });
}
