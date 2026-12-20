import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/rbac";
import {
  createPresignedPrivateDownload,
  createPresignedUpload,
} from "@/lib/storage/r2";

const presignUploadSchema = z.object({
  purpose: z.enum(["PRODUCT_MEDIA", "UPI_PROOF", "SUPPLIER_KYC", "INVOICE_PDF"]),
  filename: z.string().min(1).max(140),
  contentType: z.string().min(3).max(100),
});

export async function POST(req: NextRequest) {
  const guard = await requireAuth();
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const parsed = presignUploadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid upload request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { purpose, filename, contentType } = parsed.data;
    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
    const uniquePrefix = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;

    if (
      purpose === "PRODUCT_MEDIA" &&
      !["SUPPLIER", "ADMIN", "SUPER_ADMIN"].includes(guard.auth.role)
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const bucketType = purpose === "PRODUCT_MEDIA" ? "PUBLIC" : "PRIVATE";
    const folder =
      purpose === "PRODUCT_MEDIA"
        ? `products/${guard.auth.userId}`
        : purpose === "UPI_PROOF"
          ? `upi-proofs/${guard.auth.userId}`
          : purpose === "SUPPLIER_KYC"
            ? `kyc/${guard.auth.userId}`
            : `invoices`;

    const key = `${folder}/${uniquePrefix}-${safeName}`;

    const presigned = await createPresignedUpload({
      bucketType,
      key,
      contentType,
    });

    return NextResponse.json(presigned);
  } catch (err) {
    console.error("R2 presign upload error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to generate R2 presigned URL",
      },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const guard = await requireAuth();
  if (!guard.ok) return guard.response;

  try {
    const key = new URL(req.url).searchParams.get("key")?.trim();
    if (!key) {
      return NextResponse.json({ error: "key query param is required" }, { status: 400 });
    }

    const isAdmin =
      guard.auth.role === "ADMIN" || guard.auth.role === "SUPER_ADMIN";
    const isOwner = key.includes(`/${guard.auth.userId}/`);

    if (!isAdmin && !isOwner) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const downloadUrl = await createPresignedPrivateDownload(key);
    return NextResponse.json({ downloadUrl });
  } catch (err) {
    console.error("R2 presign download error:", err);
    return NextResponse.json(
      { error: "Failed to generate private download URL" },
      { status: 500 }
    );
  }
}
