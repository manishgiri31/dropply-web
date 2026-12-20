import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import { roundToPaise } from "@/lib/pricing/round";

const payoutSchema = z.object({
  supplierId: z.string().min(1),
  amount: z.number().positive(),
  note: z.string().min(3),
});

export async function GET() {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const suppliers = await prisma.supplier.findMany({
    orderBy: { firmName: "asc" },
    select: {
      id: true,
      supplierCode: true,
      firmName: true,
      bankAccountLast4: true,
      bankIfsc: true,
      bankHolderName: true,
      ledgerEntries: {
        orderBy: { createdAt: "desc" },
        take: 10,
      },
    },
  });

  return NextResponse.json({
    suppliers: suppliers.map((s) => ({
      ...s,
      payableBalance: s.ledgerEntries[0]?.balanceAfter ?? 0,
    })),
  });
}

export async function POST(req: NextRequest) {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const parsed = payoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const entry = await prisma.$transaction(async (tx) => {
      const latest = await tx.supplierLedger.findFirst({
        where: { supplierId: parsed.data.supplierId },
        orderBy: { createdAt: "desc" },
      });
      const currentBalance = latest?.balanceAfter ?? 0;

      if (parsed.data.amount > currentBalance + 0.01) {
        throw new Error(
          `Payout amount (₹${parsed.data.amount}) exceeds supplier balance (₹${currentBalance})`
        );
      }

      const balanceAfter = roundToPaise(
        Math.max(0, currentBalance - parsed.data.amount)
      );

      return tx.supplierLedger.create({
        data: {
          supplierId: parsed.data.supplierId,
          type: "PAYOUT",
          amount: roundToPaise(parsed.data.amount),
          balanceAfter,
          note: parsed.data.note,
        },
      });
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    console.error("Admin payout error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to record payout" },
      { status: 400 }
    );
  }
}
