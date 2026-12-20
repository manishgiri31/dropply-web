import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth/rbac";

export async function GET() {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const [orders, pendingUpiPayments] = await Promise.all([
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 60,
      include: {
        buyer: { select: { firmName: true, gstNumber: true, gstVerified: true } },
        subOrders: {
          include: {
            supplier: { select: { firmName: true, supplierCode: true } },
          },
        },
        payments: {
          orderBy: { createdAt: "desc" },
        },
        invoice: true,
        events: {
          orderBy: { createdAt: "desc" },
          take: 3,
        },
      },
    }),
    prisma.payment.findMany({
      where: {
        provider: "UPI_MANUAL",
        status: { in: ["UNPAID", "PENDING"] },
      },
      orderBy: { createdAt: "desc" },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            grandTotal: true,
            status: true,
            paymentStatus: true,
            buyer: { select: { firmName: true } },
          },
        },
      },
    }),
  ]);

  return NextResponse.json({ orders, pendingUpiPayments });
}
