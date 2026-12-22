import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getAuthSession } from "@/lib/auth/rbac";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const auth = await getAuthSession();

    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        category: true,
        supplier: {
          select: {
            id: true,
            supplierCode: true,
            firmName: true,
            status: true,
          },
        },
        variants: {
          where: { isActive: true },
          orderBy: { baseBuyerPrice: "asc" },
          include: {
            pricingSlabs: { orderBy: { minPacks: "asc" } },
          },
        },
        reviews: {
          where: { isApproved: true },
          orderBy: { createdAt: "desc" },
          take: 20,
          include: {
            user: {
              select: { name: true },
            },
          },
        },
      },
    });

    if (!product || !product.isActive) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const compatibleProducts = await prisma.product.findMany({
      where: {
        categoryId: product.categoryId,
        isActive: true,
        id: { not: product.id },
      },
      take: 4,
      select: {
        id: true,
        name: true,
        slug: true,
        sku: true,
        brand: true,
        images: true,
        variants: {
          where: { isActive: true },
          orderBy: { baseBuyerPrice: "asc" },
          take: 1,
          select: { baseBuyerPrice: true, packLabel: true },
        },
      },
    });

    const canSeeSupplierCost =
      auth?.role === "ADMIN" ||
      auth?.role === "SUPER_ADMIN" ||
      (auth?.role === "SUPPLIER" && auth.supplierId === product.supplierId);

    const sanitizedVariants = product.variants.map((v) => ({
      id: v.id,
      variantSku: v.variantSku,
      packLabel: v.packLabel,
      sizeSpec: v.sizeSpec,
      finish: v.finish,
      color: v.color,
      unitsPerPack: v.unitsPerPack,
      moqPacks: v.moqPacks,
      ...(canSeeSupplierCost ? { supplierPrice: v.supplierPrice } : {}),
      baseBuyerPrice: v.baseBuyerPrice,
      mrp: v.mrp,
      weightGrams: v.weightGrams,
      lengthCm: v.lengthCm,
      breadthCm: v.breadthCm,
      heightCm: v.heightCm,
      stockPacks: v.stockPacks,
      pricingSlabs: v.pricingSlabs,
    }));

    return NextResponse.json({
      product: {
        ...product,
        variants: sanitizedVariants,
      },
      compatibleProducts,
    });
  } catch (err) {
    console.error("Product detail error:", err);
    return NextResponse.json({ error: "Failed to fetch product" }, { status: 500 });
  }
}
