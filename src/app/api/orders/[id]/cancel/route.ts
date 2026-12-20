import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import { enforceRateLimit } from "@/lib/auth/rate-limit";
import { cancelShiprocketOrder } from "@/lib/shiprocket";
import { refundPayment } from "@/lib/payments/razorpay";
import { notifyOrderWhatsApp } from "@/lib/whatsapp/client";
import {
  calculateCancellationAmounts,
  evaluateOrderCancellation,
} from "@/lib/orders/cancellation";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAuth(["BUYER", "ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const limited = await enforceRateLimit(req, "ORDER_CANCEL", guard.auth.userId);
  if (limited) return limited;

  try {
    const { id: orderId } = await context.params;
    const body = (await req.json().catch(() => ({}))) as {
      reason?: string;
      reasonCode?: string;
      waive?: boolean;
    };

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        buyer: true,
        items: true,
        payments: true,
        subOrders: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (
      guard.auth.role === "BUYER" &&
      order.buyer.userId !== guard.auth.userId
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const hasShippedSub = order.subOrders.some((s) =>
      ["PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY"].includes(s.status)
    );

    const isBuyerActor = guard.auth.role === "BUYER";
    if (isBuyerActor && (order.status === "SHIPPED" || hasShippedSub)) {
      return NextResponse.json(
        { error: "Order has already shipped. Please contact support." },
        { status: 409 }
      );
    }

    const [preSetting, postSetting] = await Promise.all([
      prisma.setting.findUnique({ where: { key: "cancellation.preShipChargePercent" } }),
      prisma.setting.findUnique({ where: { key: "cancellation.postShipChargePercent" } }),
    ]);

    const evalResult = evaluateOrderCancellation({
      status: order.status,
      subOrdersCount: order.subOrders.length,
      hasShippedSubOrder: hasShippedSub,
      preShipChargePercent: preSetting ? Number(preSetting.value) : undefined,
      postShipChargePercent: postSetting ? Number(postSetting.value) : undefined,
    });

    if (!evalResult.ok) {
      return NextResponse.json({ error: evalResult.error }, { status: 409 });
    }

    const wantsWaive =
      body.waive === true &&
      (guard.auth.role === "ADMIN" || guard.auth.role === "SUPER_ADMIN");

    const quote = wantsWaive
      ? {
          feePercent: 0,
          feeAmount: 0,
          refundAmount: order.amountPaid,
          waived: true,
        }
      : calculateCancellationAmounts({
          feePercent: evalResult.feePercent,
          amountPaid: order.amountPaid,
        });

    // Cancel any manifested Shiprocket shipments first
    for (const sub of order.subOrders) {
      if (sub.waybill) {
        try {
          await cancelShiprocketOrder([sub.waybill]);
        } catch (err) {
          console.error(`Shiprocket cancel error for AWB ${sub.waybill}:`, err);
        }
      }
    }

    // Trigger Razorpay refund if captured via Razorpay and refundAmount > 0
    let refundId: string | null = null;
    let refundStatus = "NONE";
    let refundError: string | null = null;

    const rzpPayment = order.payments.find(
      (p) => p.provider === "RAZORPAY" && p.razorpayPaymentId && p.status !== "FAILED"
    );

    if (quote.refundAmount > 0 && rzpPayment?.razorpayPaymentId) {
      try {
        const res = await refundPayment(
          rzpPayment.razorpayPaymentId,
          Math.round(quote.refundAmount * 100),
          {
            orderNumber: order.orderNumber,
            stage: evalResult.stage,
          }
        );
        refundId = res.refundId;
        refundStatus = "INITIATED";
      } catch (err) {
        refundStatus = "FAILED";
        refundError = err instanceof Error ? err.message : "Refund failed";
      }
    }

    const cancellation = await prisma.$transaction(async (tx) => {
      const claim = await tx.order.updateMany({
        where: { id: order.id, status: { not: "CANCELLED" } },
        data: { status: "CANCELLED", amountDue: 0 },
      });
      if (claim.count === 0) {
        throw new Error("Order was already cancelled concurrently");
      }

      if (order.stockReserved) {
        for (const item of order.items) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stockPacks: { increment: item.packsQty } },
          });
        }
      }

      await tx.supplierSubOrder.updateMany({
        where: { orderId: order.id },
        data: { status: "CANCELLED" },
      });

      const created = await tx.orderCancellation.create({
        data: {
          orderId: order.id,
          reasonCode: body.reasonCode || "OTHER",
          reason: body.reason?.slice(0, 500) || null,
          stage: evalResult.stage,
          feePercent: quote.feePercent,
          feeAmount: quote.feeAmount,
          refundAmount: quote.refundAmount,
          refundId,
          refundStatus,
          refundError,
          waived: quote.waived,
        },
      });

      await tx.orderEvent.create({
        data: {
          orderId: order.id,
          type: "ORDER_CANCELLED",
          reason: `Cancelled (${evalResult.stage}, fee ₹${quote.feeAmount}, refund ₹${quote.refundAmount})`,
        },
      });

      return created;
    });

    void notifyOrderWhatsApp(order.id, "ORDER_CANCELLED");

    return NextResponse.json({ ok: true, cancellation });
  } catch (err) {
    console.error("Order cancel error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Cancellation failed" },
      { status: 500 }
    );
  }
}
