import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

const updateBuyerSchema = z.object({
  buyerId: z.string().min(1),
  gstVerificationStatus: z.enum(["UNVERIFIED", "PENDING", "VERIFIED", "REJECTED"]),
  status: z.enum(["PENDING", "ACTIVE", "SUSPENDED", "BLOCKED"]).optional(),
});

export async function GET() {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const buyers = await prisma.buyer.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { email: true, mobile: true, mobileVerified: true } },
    },
  });

  return NextResponse.json({ buyers });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const parsed = updateBuyerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await prisma.buyer.update({
      where: { id: parsed.data.buyerId },
      data: {
        gstVerificationStatus: parsed.data.gstVerificationStatus,
        gstVerified: parsed.data.gstVerificationStatus === "VERIFIED",
        ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
      },
    });

    return NextResponse.json({ buyer: updated });
  } catch (err) {
    console.error("Update buyer error:", err);
    return NextResponse.json({ error: "Failed to update buyer" }, { status: 500 });
  }
}
