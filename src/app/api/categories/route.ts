import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { products: { where: { isActive: true } } },
        },
      },
    });
    return NextResponse.json({ categories });
  } catch (err) {
    console.error("Categories fetch error:", err);
    return NextResponse.json({ error: "Failed to load categories" }, { status: 500 });
  }
}
