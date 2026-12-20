import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

const docSchema = z.object({
  documentType: z.enum([
    "GST_CERTIFICATE",
    "PAN_CARD",
    "BUSINESS_REGISTRATION",
    "SHOP_IMAGE",
    "OTHER",
  ]),
  fileUrl: z.string().min(3),
  fileName: z.string().min(1),
  fileSize: z.number().int().nonnegative().default(0),
  mimeType: z.string().default("application/pdf"),
  key: z.string().min(3),
});

export async function GET() {
  const guard = await requireAuth(["BUYER"]);
  if (!guard.ok) return guard.response;

  const buyer = await prisma.buyer.findUnique({ where: { userId: guard.auth.userId } });
  if (!buyer) return NextResponse.json({ documents: [] });

  const documents = await prisma.buyerDocument.findMany({
    where: { buyerId: buyer.id },
    orderBy: { uploadedAt: "desc" },
  });
  return NextResponse.json({ documents });
}

export async function POST(req: NextRequest) {
  const guard = await requireAuth(["BUYER"]);
  if (!guard.ok) return guard.response;

  const body = await req.json();
  const parsed = docSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid KYC document metadata" }, { status: 400 });
  }

  const buyer = await prisma.buyer.findUnique({ where: { userId: guard.auth.userId } });
  if (!buyer) return NextResponse.json({ error: "Buyer not found" }, { status: 404 });

  const doc = await prisma.buyerDocument.upsert({
    where: {
      buyerId_documentType: {
        buyerId: buyer.id,
        documentType: parsed.data.documentType,
      },
    },
    update: {
      fileUrl: parsed.data.fileUrl,
      fileName: parsed.data.fileName,
      fileSize: parsed.data.fileSize,
      mimeType: parsed.data.mimeType,
      key: parsed.data.key,
    },
    create: {
      buyerId: buyer.id,
      documentType: parsed.data.documentType,
      fileUrl: parsed.data.fileUrl,
      fileName: parsed.data.fileName,
      fileSize: parsed.data.fileSize,
      mimeType: parsed.data.mimeType,
      key: parsed.data.key,
    },
  });

  return NextResponse.json({ ok: true, document: doc });
}
