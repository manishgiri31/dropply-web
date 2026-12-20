import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

export async function GET() {
  const guard = await requireAuth(["SUPPLIER"]);
  if (!guard.ok) return guard.response;

  const supplier = await prisma.supplier.findUnique({
    where: { userId: guard.auth.userId },
    include: {
      ledgerEntries: { orderBy: { createdAt: "desc" }, take: 50 },
      payments: { orderBy: { createdAt: "desc" }, take: 25 },
    },
  });
  if (!supplier) return NextResponse.json({ error: "Supplier not found" }, { status: 404 });

  const balance = supplier.ledgerEntries[0]?.balanceAfter ?? 0;

  return NextResponse.json({
    currentBalance: balance,
    ledgerEntries: supplier.ledgerEntries,
    payments: supplier.payments,
  });
}
