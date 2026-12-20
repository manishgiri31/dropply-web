import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAuth(["BUYER", "ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      buyer: {
        select: {
          id: true,
          userId: true,
          firmName: true,
          ownerName: true,
          gstNumber: true,
          gstVerified: true,
          stateCode: true,
        },
      },
      items: true,
      subOrders: {
        include: {
          supplier: { select: { firmName: true, supplierCode: true } },
        },
      },
      payments: true,
      invoice: true,
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (guard.auth.role === "BUYER" && order.buyer.userId !== guard.auth.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ order });
}
