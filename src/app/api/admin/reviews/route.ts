import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

export async function GET() {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const reviews = await prisma.review.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      product: { select: { name: true, sku: true } },
      user: { select: { name: true, email: true } },
    },
  });
  return NextResponse.json({ reviews });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const { id, isApproved } = await req.json();
  const updated = await prisma.review.update({
    where: { id },
    data: { isApproved: Boolean(isApproved) },
  });
  return NextResponse.json({ ok: true, review: updated });
}
