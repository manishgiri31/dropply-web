import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

const updateSupplierSchema = z.object({
  supplierId: z.string().min(1),
  status: z.enum(["PENDING", "ACTIVE", "SUSPENDED", "BLOCKED"]).optional(),
  gstVerified: z.boolean().optional(),
  defaultMarginPercent: z.number().min(1).max(60).optional(),
});

export async function GET() {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const suppliers = await prisma.supplier.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      supplierCode: true,
      firmName: true,
      ownerName: true,
      businessType: true,
      gstNumber: true,
      gstVerified: true,
      panNumber: true,
      bankAccountLast4: true,
      bankIfsc: true,
      kycDocKey: true,
      status: true,
      defaultMarginPercent: true,
      createdAt: true,
      user: { select: { email: true, mobile: true, mobileVerified: true } },
      warehouses: true,
    },
  });

  return NextResponse.json({ suppliers });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const parsed = updateSupplierSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await prisma.supplier.update({
      where: { id: parsed.data.supplierId },
      data: {
        ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
        ...(parsed.data.gstVerified !== undefined
          ? { gstVerified: parsed.data.gstVerified }
          : {}),
        ...(parsed.data.defaultMarginPercent !== undefined
          ? { defaultMarginPercent: parsed.data.defaultMarginPercent }
          : {}),
      },
    });

    return NextResponse.json({ supplier: updated });
  } catch (err) {
    console.error("Update supplier error:", err);
    return NextResponse.json({ error: "Failed to update supplier" }, { status: 500 });
  }
}
