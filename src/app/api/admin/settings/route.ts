import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

export async function GET() {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const [settings, cancellationPolicy] = await Promise.all([
    prisma.setting.findMany({ orderBy: { key: "asc" } }),
    prisma.cancellationPolicy.findUnique({ where: { id: "singleton" } }),
  ]);

  return NextResponse.json({ settings, cancellationPolicy });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const body = await req.json();

  if (
    typeof body.preShipChargePercent === "number" ||
    typeof body.postShipChargePercent === "number"
  ) {
    const policy = await prisma.cancellationPolicy.upsert({
      where: { id: "singleton" },
      update: {
        ...(typeof body.preShipChargePercent === "number" && {
          preShipChargePercent: body.preShipChargePercent,
        }),
        ...(typeof body.postShipChargePercent === "number" && {
          postShipChargePercent: body.postShipChargePercent,
        }),
        updatedById: guard.auth.userId,
      },
      create: {
        id: "singleton",
        preShipChargePercent: body.preShipChargePercent ?? 2.0,
        postShipChargePercent: body.postShipChargePercent ?? 20.0,
        updatedById: guard.auth.userId,
      },
    });
    return NextResponse.json({ ok: true, cancellationPolicy: policy });
  }

  if (body.key && body.value !== undefined) {
    const updated = await prisma.setting.upsert({
      where: { key: String(body.key) },
      update: { value: String(body.value) },
      create: { key: String(body.key), value: String(body.value) },
    });
    return NextResponse.json({ ok: true, setting: updated });
  }

  return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
}
