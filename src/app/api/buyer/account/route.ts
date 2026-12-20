import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

const updateSchema = z.object({
  ownerName: z.string().min(2).optional(),
  addressLine1: z.string().min(4).optional(),
  addressLine2: z.string().optional(),
  city: z.string().min(2).optional(),
  state: z.string().min(2).optional(),
  pincode: z.string().regex(/^\d{6}$/).optional(),
  gstNumber: z.string().length(15).optional().or(z.literal("")),
});

export async function GET() {
  const guard = await requireAuth(["BUYER"]);
  if (!guard.ok) return guard.response;

  const buyer = await prisma.buyer.findUnique({
    where: { userId: guard.auth.userId },
    include: {
      user: { select: { email: true, mobile: true, emailVerified: true, mobileVerified: true } },
      duesEntries: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
  if (!buyer) return NextResponse.json({ error: "Buyer not found" }, { status: 404 });

  return NextResponse.json({ buyer });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAuth(["BUYER"]);
  if (!guard.ok) return guard.response;

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid profile fields" }, { status: 400 });
  }

  const data = parsed.data;
  const updated = await prisma.buyer.update({
    where: { userId: guard.auth.userId },
    data: {
      ...(data.ownerName && { ownerName: data.ownerName }),
      ...(data.addressLine1 && { addressLine1: data.addressLine1 }),
      ...(data.addressLine2 !== undefined && { addressLine2: data.addressLine2 }),
      ...(data.city && { city: data.city }),
      ...(data.state && { state: data.state }),
      ...(data.pincode && { pincode: data.pincode }),
      ...(data.gstNumber !== undefined && {
        gstNumber: data.gstNumber ? data.gstNumber.toUpperCase() : null,
        gstVerified: false,
        gstVerificationStatus: data.gstNumber ? "PENDING" : "UNVERIFIED",
      }),
    },
  });

  return NextResponse.json({ ok: true, buyer: updated });
}
