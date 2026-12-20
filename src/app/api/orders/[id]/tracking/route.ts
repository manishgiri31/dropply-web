import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import { trackShiprocketShipment } from "@/lib/shiprocket";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAuth();
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      buyer: { select: { userId: true } },
      subOrders: {
        include: {
          supplier: { select: { firmName: true, supplierCode: true } },
          warehouse: { select: { city: true, pincode: true } },
          trackingEvents: { orderBy: { timestamp: "desc" } },
        },
      },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (guard.auth.role === "BUYER" && order.buyer.userId !== guard.auth.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const liveSubOrders = await Promise.all(
    order.subOrders.map(async (sub) => {
      const live = sub.waybill ? await trackShiprocketShipment(sub.waybill) : null;
      return {
        ...sub,
        liveTracking: live,
      };
    })
  );

  return NextResponse.json({
    orderNumber: order.orderNumber,
    status: order.status,
    subOrders: liveSubOrders,
  });
}
