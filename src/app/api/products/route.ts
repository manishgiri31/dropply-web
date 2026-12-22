import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category")?.trim();
    const hsnCode = searchParams.get("hsnCode")?.trim();
    const material = searchParams.get("material")?.trim();
    const brand = searchParams.get("brand")?.trim();
    const finish = searchParams.get("finish")?.trim();
    const q = searchParams.get("q")?.trim();
    const inStock = searchParams.get("inStock") === "true";
    const minPrice = Number(searchParams.get("minPrice") || "0");
    const maxPrice = Number(searchParams.get("maxPrice") || "0");
    const maxMoq = Number(searchParams.get("maxMoq") || "0");
    const sort = searchParams.get("sort")?.trim() || "newest";
    const page = Math.max(1, Number(searchParams.get("page") || "1"));
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || "12")));

    const variantFilter: Prisma.ProductVariantWhereInput = {
      isActive: true,
      ...(inStock ? { stockPacks: { gt: 0 } } : {}),
      ...(maxMoq > 0 ? { moqPacks: { lte: maxMoq } } : {}),
      ...(minPrice > 0 || maxPrice > 0
        ? {
            baseBuyerPrice: {
              ...(minPrice > 0 ? { gte: minPrice } : {}),
              ...(maxPrice > 0 ? { lte: maxPrice } : {}),
            },
          }
        : {}),
    };

    const hasVariantFilter =
      inStock || maxMoq > 0 || minPrice > 0 || maxPrice > 0;

    const where: Prisma.ProductWhereInput = {
      isActive: true,
      supplier: { status: "ACTIVE" },
      ...(category
        ? {
            category: {
              OR: [{ slug: category }, { id: category }],
            },
          }
        : {}),
      ...(hsnCode ? { hsnCode: { startsWith: hsnCode } } : {}),
      ...(material ? { material: { contains: material, mode: "insensitive" } } : {}),
      ...(brand ? { brand: { contains: brand, mode: "insensitive" } } : {}),
      ...(finish ? { finish: { contains: finish, mode: "insensitive" } } : {}),
      ...(hasVariantFilter ? { variants: { some: variantFilter } } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { sku: { contains: q, mode: "insensitive" } },
              { brand: { contains: q, mode: "insensitive" } },
              { hsnCode: { contains: q, mode: "insensitive" } },
              { material: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.ProductOrderByWithRelationInput =
      sort === "name_asc" ? { name: "asc" } : { createdAt: "desc" };

    const [total, fetchedProducts] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy,
        select: {
          id: true,
          sku: true,
          name: true,
          slug: true,
          brand: true,
          description: true,
          hsnCode: true,
          gstRate: true,
          material: true,
          finish: true,
          images: true,
          category: { select: { id: true, name: true, slug: true, hsnDefault: true } },
          supplier: { select: { id: true, supplierCode: true, firmName: true } },
          variants: {
            where: { isActive: true },
            orderBy: { baseBuyerPrice: "asc" },
            select: {
              id: true,
              variantSku: true,
              packLabel: true,
              sizeSpec: true,
              unitsPerPack: true,
              moqPacks: true,
              baseBuyerPrice: true,
              mrp: true,
              weightGrams: true,
              stockPacks: true,
              pricingSlabs: {
                orderBy: { minPacks: "asc" },
                select: {
                  id: true,
                  minPacks: true,
                  maxPacks: true,
                  buyerUnitPrice: true,
                },
              },
            },
          },
        },
      }),
    ]);

    const products = [...fetchedProducts];
    if (sort === "price_asc") {
      products.sort(
        (a, b) =>
          (a.variants[0]?.baseBuyerPrice ?? Number.MAX_SAFE_INTEGER) -
          (b.variants[0]?.baseBuyerPrice ?? Number.MAX_SAFE_INTEGER)
      );
    } else if (sort === "price_desc") {
      products.sort(
        (a, b) =>
          (b.variants[0]?.baseBuyerPrice ?? 0) -
          (a.variants[0]?.baseBuyerPrice ?? 0)
      );
    } else if (sort === "moq_asc") {
      products.sort(
        (a, b) =>
          (a.variants[0]?.moqPacks ?? Number.MAX_SAFE_INTEGER) -
          (b.variants[0]?.moqPacks ?? Number.MAX_SAFE_INTEGER)
      );
    }

    return NextResponse.json({
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error("Products list error:", err);
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}
