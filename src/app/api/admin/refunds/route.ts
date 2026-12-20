import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

export async function GET() {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN", "ACCOUNTS"]);
  if (!guard.ok) return guard.response;

  const cancellations = await prisma.orderCancellation.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      order: {
        select: {
          orderNumber: true,
          grandTotal: true,
          buyer: { select: { firmName: true } },
        },
      },
    },
  });
  return NextResponse.json({ cancellations });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN", "ACCOUNTS"]);
  if (!guard.ok) return guard.response;

  const { id, refundStatus, refundId } = await req.json();
  const updated = await prisma.orderCancellation.update({
    where: { id },
    data: {
      refundStatus,
      ...(refundId && { refundId }),
      ...(refundStatus === "PROCESSED" && { refundedAt: new Date() }),
    },
  });
  return NextResponse.json({ ok: true, cancellation: updated });
}
