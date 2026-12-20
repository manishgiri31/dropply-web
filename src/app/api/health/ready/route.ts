import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ ready: true, db: "connected" });
  } catch {
    return NextResponse.json({ ready: false, db: "disconnected" }, { status: 503 });
  }
}
