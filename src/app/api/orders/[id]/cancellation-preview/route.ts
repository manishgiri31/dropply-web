import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import { buildCancellationQuote } from "@/lib/orders/cancellation-gate";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAuth();
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const isBuyer = guard.auth.role === "BUYER";

  if (isBuyer) {
    const order = await prisma.order.findUnique({
      where: { id },
      select: { buyer: { select: { userId: true } } },
    });
    if (!order || order.buyer.userId !== guard.auth.userId) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
  }

  const quote = await buildCancellationQuote(id, isBuyer);
  return NextResponse.json(quote);
}
