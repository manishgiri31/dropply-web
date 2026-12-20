import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import { encryptSecret } from "@/lib/crypto/encryption";

const patchSchema = z.object({
  firmName: z.string().min(2).optional(),
  ownerName: z.string().min(2).optional(),
  businessType: z.string().min(2).optional(),
  website: z.string().optional(),
  bankName: z.string().optional(),
  bankHolderName: z.string().optional(),
  bankIfsc: z.string().optional(),
  bankAccountNumber: z.string().min(6).optional(),
  materialSegments: z.array(z.string()).optional(),
});

export async function GET() {
  const guard = await requireAuth(["SUPPLIER"]);
  if (!guard.ok) return guard.response;

  const supplier = await prisma.supplier.findUnique({
    where: { userId: guard.auth.userId },
    include: {
      warehouses: true,
      documents: { orderBy: { uploadedAt: "desc" } },
      ledgerEntries: { orderBy: { createdAt: "desc" }, take: 30 },
    },
  });

  if (!supplier) {
    return NextResponse.json({ error: "Supplier profile not found" }, { status: 404 });
  }

  return NextResponse.json({
    supplier: {
      id: supplier.id,
      supplierCode: supplier.supplierCode,
      firmName: supplier.firmName,
      ownerName: supplier.ownerName,
      businessType: supplier.businessType,
      gstNumber: supplier.gstNumber,
      gstVerified: supplier.gstVerified,
      panNumber: supplier.panNumber,
      bankName: supplier.bankName,
      bankHolderName: supplier.bankHolderName,
      bankIfsc: supplier.bankIfsc,
      bankAccountLast4: supplier.bankAccountLast4,
      website: supplier.website,
      status: supplier.status,
      defaultMarginPercent: supplier.defaultMarginPercent,
      materialSegments: supplier.materialSegments,
      warehouses: supplier.warehouses,
      documents: supplier.documents,
      ledgerEntries: supplier.ledgerEntries,
    },
  });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAuth(["SUPPLIER"]);
  if (!guard.ok) return guard.response;

  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid supplier profile update" }, { status: 400 });
  }

  const data = parsed.data;
  const bankFields: Record<string, string> = {};
  if (data.bankAccountNumber) {
    bankFields.bankAccountEnc = encryptSecret(data.bankAccountNumber);
    bankFields.bankAccountLast4 = data.bankAccountNumber.slice(-4);
  }

  const updated = await prisma.supplier.update({
    where: { userId: guard.auth.userId },
    data: {
      ...(data.firmName && { firmName: data.firmName }),
      ...(data.ownerName && { ownerName: data.ownerName }),
      ...(data.businessType && { businessType: data.businessType }),
      ...(data.website !== undefined && { website: data.website }),
      ...(data.bankName !== undefined && { bankName: data.bankName }),
      ...(data.bankHolderName !== undefined && { bankHolderName: data.bankHolderName }),
      ...(data.bankIfsc !== undefined && { bankIfsc: data.bankIfsc.toUpperCase() }),
      ...(data.materialSegments && { materialSegments: data.materialSegments }),
      ...bankFields,
    },
  });

  return NextResponse.json({ ok: true, supplier: { id: updated.id, firmName: updated.firmName } });
}
