import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  if (q.length < 2) {
    return NextResponse.json({ products: [] });
  }

  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { sku: { contains: q, mode: "insensitive" } },
        { hsnCode: { contains: q, mode: "insensitive" } },
        { brand: { contains: q, mode: "insensitive" } },
        { material: { contains: q, mode: "insensitive" } },
        { specCode: { contains: q, mode: "insensitive" } },
      ],
    },
    include: {
      category: { select: { name: true, slug: true } },
      variants: {
        where: { isActive: true },
        orderBy: { baseBuyerPrice: "asc" },
        take: 1,
      },
    },
    take: 12,
  });

  return NextResponse.json({
    products: products.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      hsnCode: p.hsnCode,
      brand: p.brand,
      category: p.category.name,
      minPrice: p.variants[0]?.baseBuyerPrice ?? null,
    })),
  });
}
