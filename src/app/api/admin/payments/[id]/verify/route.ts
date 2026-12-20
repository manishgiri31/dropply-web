import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import { finalizeCapturedPayment } from "@/lib/orders/finalize-payment";

const verifySchema = z.object({
  action: z.enum(["APPROVE", "REJECT"]),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  try {
    const { id: paymentId } = await context.params;
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
    });

    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    if (parsed.data.action === "REJECT") {
      const updated = await prisma.payment.update({
        where: { id: paymentId },
        data: {
          status: "FAILED",
          verifiedByAdminId: guard.auth.userId,
        },
      });
      return NextResponse.json({ ok: true, payment: updated });
    }

    const result = await finalizeCapturedPayment({
      orderId: payment.orderId,
      paymentId: payment.id,
      amountPaid: payment.amount,
      verifiedByAdminId: guard.auth.userId,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("Admin UPI verify error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Verification failed" },
      { status: 500 }
    );
  }
}
