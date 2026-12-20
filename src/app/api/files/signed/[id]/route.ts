import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/rbac";
import { createPresignedPrivateDownload } from "@/lib/storage/r2";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAuth();
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const key = req.nextUrl.searchParams.get("key") || decodeURIComponent(id);
  const url = await createPresignedPrivateDownload(key, 300);
  if (!url) {
    return NextResponse.json(
      { error: "Private R2 storage not configured for download" },
      { status: 503 }
    );
  }
  return NextResponse.json({ url });
}
