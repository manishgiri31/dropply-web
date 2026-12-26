import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { ProductDetailClient } from "@/components/store/product-detail-client";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product
    .findUnique({
      where: { slug },
      select: {
        name: true,
        sku: true,
        description: true,
        hsnCode: true,
        images: true,
        isActive: true,
        category: { select: { name: true } },
      },
    })
    .catch(() => null);

  if (!product || !product.isActive) {
    return { title: "Product Not Found | Dropply Enterprises" };
  }

  const title = `${product.name} (${product.sku}) | Dropply Enterprises`;
  const description =
    product.description ||
    `Wholesale ${product.name} in ${product.category.name} (HSN ${product.hsnCode}). Box-packed B2B pricing and GST invoicing.`;

  return {
    title,
    description,
    alternates: { canonical: `https://dropply.in/products/${slug}` },
    openGraph: {
      title,
      description,
      images: product.images[0] ? [{ url: product.images[0], alt: product.name }] : undefined,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const product = await prisma.product
    .findUnique({
      where: { slug },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        supplier: {
          select: {
            firmName: true,
            supplierCode: true,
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
            user: { select: { name: true } },
          },
        },
      },
    })
    .catch(() => null);

  if (!product || !product.isActive) notFound();

  const compatibleProducts = await prisma.product
    .findMany({
      where: {
        categoryId: product.categoryId,
        isActive: true,
        id: { not: product.id },
      },
      take: 4,
      orderBy: { createdAt: "desc" },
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
        category: { select: { name: true, slug: true } },
        supplier: { select: { firmName: true, supplierCode: true } },
        variants: {
          where: { isActive: true },
          orderBy: { baseBuyerPrice: "asc" },
          select: {
            id: true,
            variantSku: true,
            packLabel: true,
            sizeSpec: true,
            moqPacks: true,
            baseBuyerPrice: true,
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
    })
    .catch(() => []);

  const serializedProduct = {
    id: product.id,
    sku: product.sku,
    name: product.name,
    slug: product.slug,
    brand: product.brand,
    description: product.description,
    hsnCode: product.hsnCode,
    gstRate: product.gstRate,
    material: product.material,
    finish: product.finish,
    warranty: product.warranty,
    countryOfOrigin: product.countryOfOrigin,
    images: product.images,
    category: product.category,
    supplier: product.supplier,
    variants: product.variants.map((v) => ({
      id: v.id,
      variantSku: v.variantSku,
      packLabel: v.packLabel,
      sizeSpec: v.sizeSpec,
      finish: v.finish,
      color: v.color,
      unitsPerPack: v.unitsPerPack,
      moqPacks: v.moqPacks,
      baseBuyerPrice: v.baseBuyerPrice,
      mrp: v.mrp,
      weightGrams: v.weightGrams,
      lengthCm: v.lengthCm,
      breadthCm: v.breadthCm,
      heightCm: v.heightCm,
      stockPacks: v.stockPacks,
      imageUrl: v.imageUrl,
      pricingSlabs: v.pricingSlabs,
    })),
    reviews: product.reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      body: r.body,
      verifiedPurchase: r.verifiedPurchase,
      createdAt: r.createdAt.toISOString(),
      userName: r.user?.name || "Verified Trade Buyer",
    })),
  };

  return (
    <ProductDetailClient
      product={serializedProduct}
      compatibleProducts={compatibleProducts}
    />
  );
}
