import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

const patchSchema = z.object({
  id: z.string().min(1).optional(),
  markAll: z.boolean().optional(),
});

export async function GET() {
  const guard = await requireAuth(["SUPPLIER"]);
  if (!guard.ok) return guard.response;

  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: guard.auth.userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.notification.count({
      where: { userId: guard.auth.userId, isRead: false },
    }),
  ]);

  return NextResponse.json({ notifications, unreadCount });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAuth(["SUPPLIER"]);
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => ({}));
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success || (!parsed.data.id && !parsed.data.markAll)) {
    return NextResponse.json(
      { error: "Provide notification id or markAll: true" },
      { status: 400 }
    );
  }

  if (parsed.data.markAll) {
    await prisma.notification.updateMany({
      where: { userId: guard.auth.userId, isRead: false },
      data: { isRead: true },
    });
  } else if (parsed.data.id) {
    const existing = await prisma.notification.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, userId: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Notification not found" }, { status: 404 });
    }
    if (existing.userId !== guard.auth.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    await prisma.notification.update({
      where: { id: parsed.data.id },
      data: { isRead: true },
    });
  }

  const unreadCount = await prisma.notification.count({
    where: { userId: guard.auth.userId, isRead: false },
  });

  return NextResponse.json({ ok: true, unreadCount });
}
