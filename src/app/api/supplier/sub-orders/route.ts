import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

export async function GET() {
  const guard = await requireAuth(["SUPPLIER"]);
  if (!guard.ok) return guard.response;

  const supplier = await prisma.supplier.findUnique({
    where: { userId: guard.auth.userId },
  });
  if (!supplier) {
    return NextResponse.json({ error: "Supplier not found" }, { status: 404 });
  }

  const [subOrders, ledgerEntries] = await Promise.all([
    prisma.supplierSubOrder.findMany({
      where: { supplierId: supplier.id },
      orderBy: { createdAt: "desc" },
      include: {
        warehouse: true,
        items: true,
        order: {
          select: {
            orderNumber: true,
            shippingCity: true,
            shippingState: true,
            shippingPincode: true,
            paymentMode: true,
            paymentStatus: true,
            createdAt: true,
          },
        },
      },
    }),
    prisma.supplierLedger.findMany({
      where: { supplierId: supplier.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  const currentBalance = ledgerEntries[0]?.balanceAfter ?? 0;

  return NextResponse.json({
    subOrders,
    ledgerEntries,
    currentBalance,
    supplierStatus: supplier.status,
  });
}
