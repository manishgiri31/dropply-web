import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN", "SALES"]);
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const lead = await prisma.lead.findUnique({
    where: { id },
    include: {
      activities: { orderBy: { createdAt: "desc" } },
      notes: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  return NextResponse.json({ lead });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN", "SALES"]);
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const body = await req.json();

  if (body.noteContent) {
    const note = await prisma.leadNote.create({
      data: {
        leadId: id,
        authorId: guard.auth.userId,
        authorName: guard.auth.email,
        content: String(body.noteContent),
      },
    });
    return NextResponse.json({ ok: true, note });
  }

  if (body.activityDescription) {
    const activity = await prisma.leadActivity.create({
      data: {
        leadId: id,
        performedBy: guard.auth.userId,
        performedByName: guard.auth.email,
        type: String(body.activityType || "CALL"),
        description: String(body.activityDescription),
        outcome: body.outcome ? String(body.outcome) : null,
      },
    });
    return NextResponse.json({ ok: true, activity });
  }

  const updated = await prisma.lead.update({
    where: { id },
    data: {
      ...(body.status && { status: body.status }),
      ...(body.priority && { priority: body.priority }),
      ...(body.lostReason !== undefined && { lostReason: body.lostReason }),
      ...(body.status === "CONVERTED" && { convertedAt: new Date() }),
    },
  });

  return NextResponse.json({ ok: true, lead: updated });
}
