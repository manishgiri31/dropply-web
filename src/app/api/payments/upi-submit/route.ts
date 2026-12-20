import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import {
  baseEmailTemplate,
  escapeHtml,
  sendAccountEmail,
  sendEmail,
} from "@/lib/email";
import { formatCurrency } from "@/lib/utils";

const upiSubmitSchema = z.object({
  orderId: z.string().min(1),
  utrNumber: z.string().min(8).max(40),
  screenshotKey: z.string().min(3).optional(),
});

export async function POST(req: NextRequest) {
  const guard = await requireAuth(["BUYER"]);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const parsed = upiSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid UTR / Transaction ID (8–40 characters)." },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { id: parsed.data.orderId },
      include: {
        buyer: {
          include: { user: { select: { email: true } } },
        },
      },
    });

    if (!order || order.buyer.userId !== guard.auth.userId) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (order.stockReserved || order.paymentStatus === "PAID") {
      return NextResponse.json(
        { error: "Order payment has already been finalized" },
        { status: 409 }
      );
    }

    const cleanUtr = parsed.data.utrNumber.trim();

    const payment = await prisma.$transaction(async (tx) => {
      const created = await tx.payment.create({
        data: {
          orderId: order.id,
          provider: "UPI_MANUAL",
          utrNumber: cleanUtr,
          screenshotKey: parsed.data.screenshotKey ?? null,
          amount: order.amountDue,
          status: "PENDING",
        },
      });

      await tx.order.update({
        where: { id: order.id },
        data: {
          paymentMode: "UPI_MANUAL",
          paymentStatus: "PENDING",
          status: "PENDING",
        },
      });

      await tx.orderEvent.create({
        data: {
          orderId: order.id,
          type: "PENDING_VERIFICATION",
          fromStatus: order.status,
          toStatus: "PENDING",
          actorId: guard.auth.userId,
          actorRole: guard.auth.role,
          reason: `Manual UPI UTR submitted (${cleanUtr}) — awaiting Admin verification`,
        },
      });

      return created;
    });

    const accountsEmail =
      process.env.ACCOUNTS_EMAIL?.trim() || "accounts@dropply.in";

    // Alert Accounts Desk (non-blocking)
    void sendAccountEmail({
      to: accountsEmail,
      subject: `UPI UTR Verification Needed — ${order.orderNumber}`,
      html: baseEmailTemplate(
        `UPI Payment Submitted — ${order.orderNumber}`,
        `<h2 style="margin:0 0 12px;font-size:19px;font-weight:600;color:#1d1d1f;">Manual UPI UTR Submitted</h2>
         <p style="font-size:14px;color:#333333;"><strong>Order:</strong> ${escapeHtml(order.orderNumber)}</p>
         <p style="font-size:14px;color:#333333;"><strong>Buyer Firm:</strong> ${escapeHtml(order.buyer.firmName)}</p>
         <p style="font-size:14px;color:#333333;"><strong>Payable Amount:</strong> ${escapeHtml(formatCurrency(order.amountDue))}</p>
         <p style="font-size:14px;color:#333333;"><strong>UTR / Ref:</strong> <code>${escapeHtml(cleanUtr)}</code></p>
         <p style="font-size:13px;color:#6e6e73;margin-top:16px;">Open the Dropply Admin Console to verify the UTR and push this order to Shiprocket.</p>`
      ),
    }).catch((e) => console.warn("[Accounts Email] warning:", e));

    // Send Order Confirmation email via Resend to Buyer (non-blocking)
    if (order.buyer.user.email) {
      void sendEmail({
        to: order.buyer.user.email,
        subject: `Order Received (Pending Verification) — ${order.orderNumber}`,
        html: baseEmailTemplate(
          `Order Received — ${order.orderNumber}`,
          `<h2 style="margin:0 0 12px;font-size:19px;font-weight:600;color:#1d1d1f;">Order Received — Pending Verification</h2>
           <p style="font-size:14px;color:#333333;">Thank you for ordering with Dropply Enterprises. We have received your Manual UPI reference and our accounts team is verifying your payment.</p>
           <p style="font-size:14px;color:#333333;margin-top:12px;"><strong>Order Number:</strong> ${escapeHtml(order.orderNumber)}</p>
           <p style="font-size:14px;color:#333333;"><strong>Amount:</strong> ${escapeHtml(formatCurrency(order.amountDue))}</p>
           <p style="font-size:14px;color:#333333;"><strong>UTR / Transaction ID:</strong> <code>${escapeHtml(cleanUtr)}</code></p>
           <p style="font-size:14px;color:#333333;"><strong>Status:</strong> PENDING_VERIFICATION</p>
           <p style="font-size:13px;color:#6e6e73;margin-top:16px;">Once verified, your GST Tax Invoice and Shiprocket tracking details will be emailed automatically.</p>`
        ),
      }).catch((e) => console.warn("[Buyer Order Email] warning:", e));
    }

    return NextResponse.json(
      {
        message: "Order submitted with status PENDING_VERIFICATION.",
        status: "PENDING_VERIFICATION",
        payment,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("UPI submit error:", err);
    return NextResponse.json(
      { error: "Failed to submit UPI UTR" },
      { status: 500 }
    );
  }
}
