import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const body = await req.json();

  const updated = await prisma.scheme.update({
    where: { id },
    data: {
      ...(typeof body.isActive === "boolean" && { isActive: body.isActive }),
      ...(typeof body.benefitPercent === "number" && { benefitPercent: body.benefitPercent }),
      ...(typeof body.minOrderValue === "number" && { minOrderValue: body.minOrderValue }),
    },
  });

  return NextResponse.json({ ok: true, scheme: updated });
}
