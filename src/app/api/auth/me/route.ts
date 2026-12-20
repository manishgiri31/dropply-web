import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

export async function GET() {
  const guard = await requireAuth();
  if (!guard.ok) return guard.response;

  const user = await prisma.user.findUnique({
    where: { id: guard.auth.userId },
    select: {
      id: true,
      email: true,
      mobile: true,
      role: true,
      emailVerified: true,
      mobileVerified: true,
      buyerProfile: true,
      supplierProfile: {
        select: {
          id: true,
          supplierCode: true,
          firmName: true,
          ownerName: true,
          businessType: true,
          gstNumber: true,
          gstVerified: true,
          panNumber: true,
          bankAccountLast4: true,
          bankIfsc: true,
          bankHolderName: true,
          status: true,
          defaultMarginPercent: true,
        },
      },
    },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({
    user: {
      ...user,
      verified: guard.auth.verified,
    },
  });
}
