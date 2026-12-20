import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { requireAuth } from "@/lib/auth/rbac";
import { uploadProductImage } from "@/lib/storage/r2";

export async function POST(req: NextRequest) {
  const guard = await requireAuth(["SUPPLIER", "ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "file is required" }, { status: 400 });
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Image must be under 10MB" },
        { status: 413 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const id = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
    const base = `products/${guard.auth.userId}/${id}`;

    const uploaded = await uploadProductImage(buffer, {
      orig: `${base}-orig.webp`,
      med: `${base}-med.webp`,
      thumb: `${base}-thumb.webp`,
    });

    return NextResponse.json(uploaded, { status: 201 });
  } catch (err) {
    console.error("Upload product image error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}
