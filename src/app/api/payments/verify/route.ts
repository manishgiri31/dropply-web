import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import {
  getRazorpayClient,
  isRazorpayEnabled,
  verifyRazorpayCheckoutSignature,
} from "@/lib/payments/razorpay";
import { finalizeCapturedPayment } from "@/lib/orders/finalize-payment";
import { roundToPaise } from "@/lib/pricing/round";

const verifyPaymentSchema = z.object({
  orderId: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

export async function POST(req: NextRequest) {
  if (!isRazorpayEnabled()) {
    return NextResponse.json(
      { error: "Online Razorpay payments are disabled." },
      { status: 503 }
    );
  }

  const guard = await requireAuth(["BUYER"]);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const parsed = verifyPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid verification payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } =
      parsed.data;

    const payment = await prisma.payment.findUnique({
      where: { razorpayOrderId },
      include: { order: { include: { buyer: true } } },
    });

    if (
      !payment ||
      payment.orderId !== orderId ||
      payment.order.buyer.userId !== guard.auth.userId
    ) {
      return NextResponse.json({ error: "Payment record not found" }, { status: 404 });
    }

    const sigValid = verifyRazorpayCheckoutSignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    if (!sigValid) {
      return NextResponse.json(
        { error: "Invalid Razorpay signature" },
        { status: 400 }
      );
    }

    // Double-check payment status and amount directly with Razorpay API
    const razorpay = getRazorpayClient();
    const rzpPayment = await razorpay.payments.fetch(razorpayPaymentId);

    if (rzpPayment.order_id !== razorpayOrderId) {
      return NextResponse.json(
        { error: "Razorpay order mismatch" },
        { status: 400 }
      );
    }

    if (rzpPayment.status === "authorized") {
      await razorpay.payments.capture(
        razorpayPaymentId,
        Math.round(payment.amount * 100),
        "INR"
      );
    } else if (rzpPayment.status !== "captured") {
      return NextResponse.json(
        { error: `Payment not captured (status: ${rzpPayment.status})` },
        { status: 409 }
      );
    }

    const capturedRupees = roundToPaise(Number(rzpPayment.amount) / 100);
    if (Math.abs(capturedRupees - payment.amount) > 0.05) {
      return NextResponse.json(
        { error: "Captured amount mismatch" },
        { status: 400 }
      );
    }

    await prisma.payment.update({
      where: { id: payment.id },
      data: { razorpayPaymentId },
    });

    const finalized = await finalizeCapturedPayment({
      orderId: payment.orderId,
      paymentId: payment.id,
      amountPaid: capturedRupees,
    });

    return NextResponse.json({
      ok: true,
      ...finalized,
    });
  } catch (err) {
    console.error("Razorpay verify error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Payment verification failed" },
      { status: 500 }
    );
  }
}
