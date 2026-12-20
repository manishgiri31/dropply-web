import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import { createShiprocketSubOrderShipment } from "@/lib/shiprocket";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAuth(["SUPPLIER", "ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  try {
    const { id: subOrderId } = await context.params;

    const subOrder = await prisma.supplierSubOrder.findUnique({
      where: { id: subOrderId },
      include: { supplier: true },
    });

    if (!subOrder) {
      return NextResponse.json({ error: "Sub-order not found" }, { status: 404 });
    }

    if (
      guard.auth.role === "SUPPLIER" &&
      subOrder.supplier.userId !== guard.auth.userId
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updated = await createShiprocketSubOrderShipment(subOrderId);

    return NextResponse.json({
      ok: true,
      subOrder: updated,
    });
  } catch (err) {
    console.error("Shiprocket sub-order dispatch error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to dispatch sub-order",
      },
      { status: 500 }
    );
  }
}
