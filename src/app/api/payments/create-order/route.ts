import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import { getRazorpayClient, isRazorpayEnabled } from "@/lib/payments/razorpay";
import { roundToPaise } from "@/lib/pricing/round";

const createPaymentSchema = z.object({
  orderId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  if (!isRazorpayEnabled()) {
    return NextResponse.json(
      { error: "Online Razorpay payments are disabled. Please use Manual UPI payment." },
      { status: 503 }
    );
  }

  const guard = await requireAuth(["BUYER"]);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const parsed = createPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: parsed.data.orderId },
      include: { buyer: true },
    });

    if (!order || order.buyer.userId !== guard.auth.userId) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (order.paymentStatus === "PAID" || order.stockReserved) {
      return NextResponse.json(
        { error: "Order is already paid/confirmed" },
        { status: 409 }
      );
    }

    if (order.paymentMode === "UPI_MANUAL") {
      return NextResponse.json(
        { error: "Order is configured for Manual UPI verification" },
        { status: 400 }
      );
    }

    const payableRupees =
      order.paymentMode === "ADVANCE_20"
        ? roundToPaise(order.grandTotal * 0.2)
        : roundToPaise(order.amountDue);

    const amountPaise = Math.round(payableRupees * 100);
    const razorpay = getRazorpayClient();

    const rzpOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: order.orderNumber,
      notes: {
        dropplyOrderId: order.id,
        orderNumber: order.orderNumber,
        paymentMode: order.paymentMode,
      },
    });

    const payment = await prisma.payment.create({
      data: {
        orderId: order.id,
        provider: "RAZORPAY",
        razorpayOrderId: rzpOrder.id,
        amount: payableRupees,
        status: "UNPAID",
      },
    });

    return NextResponse.json({
      paymentId: payment.id,
      razorpayOrderId: rzpOrder.id,
      razorpayKeyId: process.env.RAZORPAY_KEY_ID,
      amountPaise,
      amountRupees: payableRupees,
      currency: "INR",
      orderNumber: order.orderNumber,
    });
  } catch (err) {
    console.error("Create Razorpay order error:", err);
    return NextResponse.json(
      { error: "Failed to initiate Razorpay payment" },
      { status: 500 }
    );
  }
}
