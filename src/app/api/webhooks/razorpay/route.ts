import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { verifyRazorpayWebhookSignature } from "@/lib/payments/razorpay";
import { finalizeCapturedPayment } from "@/lib/orders/finalize-payment";
import { roundToPaise } from "@/lib/pricing/round";

interface RazorpayWebhookEvent {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        status?: string;
        error_code?: string;
        error_description?: string;
      };
    };
    refund?: {
      entity?: {
        id?: string;
        error_description?: string | null;
      };
    };
  };
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();

  if (!webhookSecret) {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "Webhook not configured" },
        { status: 503 }
      );
    }
  } else {
    const signature = req.headers.get("x-razorpay-signature");
    if (!signature || !verifyRazorpayWebhookSignature(rawBody, signature)) {
      return NextResponse.json(
        { error: "Invalid webhook signature" },
        { status: 401 }
      );
    }
  }

  let event: RazorpayWebhookEvent;
  try {
    event = JSON.parse(rawBody) as RazorpayWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  try {
    if (event.event === "payment.captured" || event.event === "order.paid") {
      const entity = event.payload?.payment?.entity;
      if (!entity?.order_id || !entity?.id) {
        return NextResponse.json({ ok: true, skipped: "missing entity" });
      }

      const payment = await prisma.payment.findUnique({
        where: { razorpayOrderId: entity.order_id },
      });
      if (!payment || payment.status === "PAID") {
        return NextResponse.json({ ok: true, alreadyProcessed: true });
      }

      await prisma.payment.update({
        where: { id: payment.id },
        data: { razorpayPaymentId: entity.id },
      });

      const amountPaid = roundToPaise((entity.amount ?? 0) / 100);
      const result = await finalizeCapturedPayment({
        orderId: payment.orderId,
        paymentId: payment.id,
        amountPaid: amountPaid > 0 ? amountPaid : payment.amount,
      });
      return NextResponse.json({ ok: true, ...result });
    }

    if (event.event === "payment.failed") {
      const entity = event.payload?.payment?.entity;
      if (entity?.order_id && entity?.id) {
        const payment = await prisma.payment.findUnique({
          where: { razorpayOrderId: entity.order_id },
        });
        if (payment) {
          const guarded = await prisma.payment.updateMany({
            where: { id: payment.id, status: { not: "PAID" } },
            data: { status: "FAILED", razorpayPaymentId: entity.id },
          });
          if (guarded.count > 0) {
            await prisma.orderEvent.create({
              data: {
                orderId: payment.orderId,
                type: "PAYMENT_FAILED",
                reason:
                  entity.error_description ||
                  entity.error_code ||
                  "Payment failed",
              },
            });
          }
        }
      }
      return NextResponse.json({ ok: true });
    }

    if (
      event.event === "refund.processed" ||
      event.event === "refund.failed"
    ) {
      const refund = event.payload?.refund?.entity;
      if (refund?.id) {
        const cancellation = await prisma.orderCancellation.findFirst({
          where: { refundId: refund.id },
        });
        if (cancellation) {
          const succeeded = event.event === "refund.processed";
          const guarded = await prisma.orderCancellation.updateMany({
            where: { id: cancellation.id, refundStatus: "INITIATED" },
            data: {
              refundStatus: succeeded ? "PROCESSED" : "FAILED",
              refundedAt: succeeded ? new Date() : null,
              refundError: succeeded
                ? null
                : refund.error_description || "Refund failed",
            },
          });
          if (guarded.count > 0 && succeeded) {
            await prisma.order.update({
              where: { id: cancellation.orderId },
              data: { paymentStatus: "REFUNDED" },
            });
          }
        }
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: true, ignored: event.event ?? "unknown" });
  } catch (err) {
    console.error("Razorpay webhook error:", err);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
