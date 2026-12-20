import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

const createStaffSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  mobile: z.string().regex(/^[6-9]\d{9}$/),
  password: z.string().min(8),
  role: z.enum(["ADMIN", "STAFF", "SALES", "SUPPORT", "DISPATCH", "ACCOUNTS"]).default("STAFF"),
  department: z
    .enum(["SALES", "MARKETING", "PRODUCTION", "ACCOUNTS", "DISPATCH", "SUPPORT"])
    .optional(),
});

export async function GET() {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const staff = await prisma.user.findMany({
    where: {
      role: {
        in: ["ADMIN", "SUPER_ADMIN", "STAFF", "SALES", "SUPPORT", "DISPATCH", "ACCOUNTS"],
      },
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      mobile: true,
      role: true,
      department: true,
      isActive: true,
      lastLogin: true,
      createdAt: true,
    },
  });
  return NextResponse.json({ staff });
}

export async function POST(req: NextRequest) {
  const guard = await requireAuth(["SUPER_ADMIN", "ADMIN"]);
  if (!guard.ok) return guard.response;

  const body = await req.json();
  const parsed = createStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid staff user fields" }, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const created = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      mobile: parsed.data.mobile,
      passwordHash,
      role: parsed.data.role,
      department: parsed.data.department,
      emailVerified: new Date(),
      mobileVerified: true,
    },
    select: { id: true, name: true, email: true, role: true, department: true },
  });

  return NextResponse.json({ ok: true, staff: created }, { status: 201 });
}
