import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

const submitSchema = z.object({
  utrNumber: z.string().min(6).max(40),
  payerName: z.string().min(2),
  payerEmail: z.string().email(),
  payerPhone: z.string().min(10),
  screenshotUrl: z.string().url().or(z.string().min(5)),
  screenshotKey: z.string().min(3),
  notes: z.string().max(300).optional(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const guard = await requireAuth(["BUYER", "ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const { orderId } = await params;
  const submissions = await prisma.paymentSubmission.findMany({
    where: { orderId },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ submissions });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const guard = await requireAuth(["BUYER"]);
  if (!guard.ok) return guard.response;

  const { orderId } = await params;
  try {
    const body = await req.json();
    const parsed = submitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Valid UTR number and payment screenshot required" },
        { status: 400 }
      );
    }

    const buyer = await prisma.buyer.findUnique({ where: { userId: guard.auth.userId } });
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!buyer || !order || order.buyerId !== buyer.id) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const duplicateUtr = await prisma.paymentSubmission.findUnique({
      where: { utrNumber: parsed.data.utrNumber.trim() },
    });
    if (duplicateUtr) {
      return NextResponse.json(
        { error: "This UTR number has already been submitted." },
        { status: 409 }
      );
    }

    const submission = await prisma.$transaction(async (tx) => {
      const created = await tx.paymentSubmission.create({
        data: {
          orderId: order.id,
          buyerId: buyer.id,
          paymentMethod: "UPI",
          utrNumber: parsed.data.utrNumber.trim(),
          payerName: parsed.data.payerName.trim(),
          payerEmail: parsed.data.payerEmail.trim(),
          payerPhone: parsed.data.payerPhone.trim(),
          screenshotUrl: parsed.data.screenshotUrl,
          screenshotKey: parsed.data.screenshotKey,
          amount: order.amountDue > 0 ? order.amountDue : order.grandTotal,
          notes: parsed.data.notes,
          ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null,
        },
      });

      await tx.payment.create({
        data: {
          orderId: order.id,
          provider: "UPI_MANUAL",
          utrNumber: parsed.data.utrNumber.trim(),
          screenshotKey: parsed.data.screenshotKey,
          amount: order.amountDue > 0 ? order.amountDue : order.grandTotal,
          status: "PENDING",
        },
      });

      return created;
    });

    return NextResponse.json({ ok: true, submission }, { status: 201 });
  } catch (err) {
    console.error("UPI submission error:", err);
    return NextResponse.json({ error: "Failed to submit UPI proof" }, { status: 500 });
  }
}
