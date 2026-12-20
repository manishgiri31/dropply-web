import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth/rbac";

const warehouseSchema = z.object({
  contactName: z.string().min(2),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Valid 10-digit mobile required"),
  addressLine1: z.string().min(8),
  city: z.string().min(2).default("Yamunanagar"),
  state: z.string().min(2).default("Haryana"),
  pincode: z.string().regex(/^\d{6}$/, "Valid 6-digit pincode required"),
});

export async function GET() {
  const guard = await requireAuth(["SUPPLIER"]);
  if (!guard.ok) return guard.response;

  const supplier = await prisma.supplier.findUnique({
    where: { userId: guard.auth.userId },
    include: { warehouses: { orderBy: { createdAt: "desc" } } },
  });

  if (!supplier) {
    return NextResponse.json({ error: "Supplier not found" }, { status: 404 });
  }

  return NextResponse.json({ warehouses: supplier.warehouses });
}

export async function POST(req: NextRequest) {
  const guard = await requireAuth(["SUPPLIER"]);
  if (!guard.ok) return guard.response;

  try {
    const supplier = await prisma.supplier.findUnique({
      where: { userId: guard.auth.userId },
    });
    if (!supplier) {
      return NextResponse.json({ error: "Supplier not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = warehouseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const pickupTag = `${supplier.supplierCode}-${data.pincode}`;

    const existing = await prisma.pickupWarehouse.findUnique({
      where: { delhiveryName: pickupTag },
    });
    if (existing) {
      return NextResponse.json(
        { error: "A pickup warehouse for this pincode is already registered" },
        { status: 409 }
      );
    }

    const warehouse = await prisma.pickupWarehouse.create({
      data: {
        supplierId: supplier.id,
        delhiveryName: pickupTag,
        contactName: data.contactName,
        phone: data.phone,
        addressLine1: data.addressLine1,
        city: data.city,
        state: data.state,
        pincode: data.pincode,
        returnAddress: data.addressLine1,
        returnCity: data.city,
        returnState: data.state,
        returnPin: data.pincode,
        status: "ACTIVE",
        isActive: true,
      },
    });

    return NextResponse.json({ warehouse }, { status: 201 });
  } catch (err) {
    console.error("Register Shiprocket warehouse error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to register pickup warehouse",
      },
      { status: 500 }
    );
  }
}
