import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

const prSchema = z.object({
  title: z.string().min(3),
  departmentCode: z.string().default("WAREHOUSE"),
  urgency: z.enum(["LOW", "NORMAL", "HIGH", "CRITICAL"]).default("NORMAL"),
  notes: z.string().optional(),
  items: z
    .array(
      z.object({
        description: z.string().min(2),
        quantity: z.number().int().min(1),
        unit: z.string().default("BOX"),
        estimatedUnitPrice: z.number().positive().optional(),
      })
    )
    .min(1),
});

export async function GET() {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const requests = await prisma.purchaseRequest.findMany({
    orderBy: { createdAt: "desc" },
    include: { items: true, purchaseOrder: { select: { id: true, poNumber: true } } },
  });
  return NextResponse.json({ requests });
}

export async function POST(req: NextRequest) {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const body = await req.json();
  const parsed = prSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid Purchase Request" }, { status: 400 });
  }

  const count = await prisma.purchaseRequest.count();
  const requestNumber = `DRP-PR-${String(count + 101)}`;

  const created = await prisma.purchaseRequest.create({
    data: {
      requestNumber,
      requestedById: guard.auth.userId,
      requestedByName: guard.auth.email,
      departmentCode: parsed.data.departmentCode,
      title: parsed.data.title,
      urgency: parsed.data.urgency,
      status: "SUBMITTED",
      notes: parsed.data.notes,
      items: { create: parsed.data.items },
    },
    include: { items: true },
  });

  return NextResponse.json({ ok: true, request: created }, { status: 201 });
}
