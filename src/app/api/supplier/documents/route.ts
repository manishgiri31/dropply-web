import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

const docSchema = z.object({
  documentType: z.enum([
    "GST_CERTIFICATE",
    "PAN_CARD",
    "BUSINESS_REGISTRATION",
    "BANK_STATEMENT",
    "CANCELLED_CHEQUE",
    "ADDRESS_PROOF",
    "OTHER",
  ]),
  fileUrl: z.string().min(3),
  fileName: z.string().min(1),
  fileSize: z.number().int().nonnegative().default(0),
  mimeType: z.string().default("application/pdf"),
  key: z.string().min(3),
});

export async function GET() {
  const guard = await requireAuth(["SUPPLIER"]);
  if (!guard.ok) return guard.response;

  const supplier = await prisma.supplier.findUnique({ where: { userId: guard.auth.userId } });
  if (!supplier) return NextResponse.json({ documents: [] });

  const documents = await prisma.supplierDocument.findMany({
    where: { supplierId: supplier.id },
    orderBy: { uploadedAt: "desc" },
  });
  return NextResponse.json({ documents });
}

export async function POST(req: NextRequest) {
  const guard = await requireAuth(["SUPPLIER"]);
  if (!guard.ok) return guard.response;

  const body = await req.json();
  const parsed = docSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid supplier document" }, { status: 400 });
  }

  const supplier = await prisma.supplier.findUnique({ where: { userId: guard.auth.userId } });
  if (!supplier) return NextResponse.json({ error: "Supplier not found" }, { status: 404 });

  const doc = await prisma.supplierDocument.create({
    data: {
      supplierId: supplier.id,
      ...parsed.data,
    },
  });

  return NextResponse.json({ ok: true, document: doc }, { status: 201 });
}
