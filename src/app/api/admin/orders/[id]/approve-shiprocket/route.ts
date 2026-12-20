import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import { finalizeCapturedPayment } from "@/lib/orders/finalize-payment";
import { createShiprocketSubOrderShipment, isShiprocketConfigured } from "@/lib/shiprocket";

/**
 * 1-click Admin action: verifies pending Manual UPI payment (if not yet captured),
 * confirms the order + issues GST invoice, and pushes every unmanifested sub-order
 * directly to Shiprocket.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  try {
    const { id: orderId } = await context.params;
    const body = (await req.json().catch(() => ({}))) as {
      pickupLocation?: string;
    };

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        payments: { orderBy: { createdAt: "desc" } },
        subOrders: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    let invoiceNumber: string | null = null;
    if (!order.stockReserved) {
      const pendingPayment = order.payments.find(
        (p) => p.status === "PENDING" || p.status === "UNPAID"
      );
      if (!pendingPayment) {
        return NextResponse.json(
          { error: "No pending payment record found for this order" },
          { status: 409 }
        );
      }

      const finalized = await finalizeCapturedPayment({
        orderId: order.id,
        paymentId: pendingPayment.id,
        amountPaid: pendingPayment.amount,
        verifiedByAdminId: guard.auth.userId,
      });
      invoiceNumber = finalized.invoiceNumber;
    }

    const subOrders = await prisma.supplierSubOrder.findMany({
      where: { orderId: order.id },
      select: { id: true, subOrderNumber: true, waybill: true },
    });

    const shipments: Array<{
      subOrderId: string;
      subOrderNumber: string;
      status: string;
      waybill?: string | null;
      error?: string;
    }> = [];

    if (!isShiprocketConfigured()) {
      shipments.push(
        ...subOrders.map((s) => ({
          subOrderId: s.id,
          subOrderNumber: s.subOrderNumber,
          status: "SKIPPED_NOT_CONFIGURED",
          waybill: s.waybill,
          error: "Shiprocket credentials are not configured in .env",
        }))
      );
    } else {
      for (const sub of subOrders) {
        if (sub.waybill) {
          shipments.push({
            subOrderId: sub.id,
            subOrderNumber: sub.subOrderNumber,
            status: "ALREADY_MANIFESTED",
            waybill: sub.waybill,
          });
          continue;
        }
        try {
          const updated = await createShiprocketSubOrderShipment(
            sub.id,
            body.pickupLocation
          );
          shipments.push({
            subOrderId: sub.id,
            subOrderNumber: sub.subOrderNumber,
            status: "PUSHED",
            waybill: updated.waybill,
          });
        } catch (err) {
          shipments.push({
            subOrderId: sub.id,
            subOrderNumber: sub.subOrderNumber,
            status: "FAILED",
            error: err instanceof Error ? err.message : "Shiprocket push failed",
          });
        }
      }
    }

    return NextResponse.json({
      ok: true,
      orderId: order.id,
      orderNumber: order.orderNumber,
      invoiceNumber,
      shipments,
    });
  } catch (err) {
    console.error("Approve & Push to Shiprocket error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Approval failed" },
      { status: 500 }
    );
  }
}
