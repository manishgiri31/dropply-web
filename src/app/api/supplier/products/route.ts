import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import { generateDefaultMarginPricing } from "@/lib/pricing/slab";

const variantInputSchema = z.object({
  variantSku: z.string().min(2),
  packLabel: z.string().min(2), // e.g. "Box of 20 Pcs"
  sizeSpec: z.string().optional(),
  unitsPerPack: z.number().int().min(1),
  moqPacks: z.number().int().min(1).default(1),
  supplierPrice: z.number().positive(),
  mrp: z.number().positive().optional(),
  weightGrams: z.number().int().min(10),
  lengthCm: z.number().positive().default(20),
  breadthCm: z.number().positive().default(15),
  heightCm: z.number().positive().default(10),
  stockPacks: z.number().int().min(0).default(0),
});

const createProductSchema = z.object({
  categoryId: z.string().min(1),
  sku: z.string().min(2),
  name: z.string().min(3),
  brand: z.string().optional(),
  description: z.string().optional(),
  hsnCode: z.string().regex(/^\d{4,8}$/, "4 to 8 digit HSN code required"),
  gstRate: z.number().refine((v) => [5, 12, 18, 28].includes(v), {
    message: "GST rate must be 5, 12, 18, or 28",
  }),
  material: z.string().optional(),
  finish: z.string().optional(),
  images: z.array(z.string().url()).default([]),
  variants: z.array(variantInputSchema).min(1),
});

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function GET() {
  const guard = await requireAuth(["SUPPLIER"]);
  if (!guard.ok) return guard.response;

  const supplier = await prisma.supplier.findUnique({
    where: { userId: guard.auth.userId },
  });
  if (!supplier) {
    return NextResponse.json({ error: "Supplier profile not found" }, { status: 404 });
  }

  const products = await prisma.product.findMany({
    where: { supplierId: supplier.id },
    orderBy: { createdAt: "desc" },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      variants: {
        include: { pricingSlabs: { orderBy: { minPacks: "asc" } } },
      },
    },
  });

  return NextResponse.json({ products, supplierStatus: supplier.status });
}

export async function POST(req: NextRequest) {
  const guard = await requireAuth(["SUPPLIER"]);
  if (!guard.ok) return guard.response;

  try {
    const supplier = await prisma.supplier.findUnique({
      where: { userId: guard.auth.userId },
    });
    if (!supplier) {
      return NextResponse.json({ error: "Supplier profile not found" }, { status: 404 });
    }
    if (supplier.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Supplier account must be approved (ACTIVE) by Admin before listing products" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const baseSlug = slugify(data.name);
    const uniqueSlug = `${baseSlug}-${data.sku.toLowerCase().replace(/[^a-z0-9]/g, "")}`;

    const product = await prisma.product.create({
      data: {
        supplierId: supplier.id,
        categoryId: data.categoryId,
        sku: data.sku.toUpperCase(),
        name: data.name,
        slug: uniqueSlug,
        brand: data.brand ?? null,
        description: data.description ?? null,
        hsnCode: data.hsnCode,
        gstRate: data.gstRate,
        material: data.material ?? null,
        finish: data.finish ?? null,
        images: data.images,
        variants: {
          create: data.variants.map((v) => {
            const marginPricing = generateDefaultMarginPricing(
              v.supplierPrice,
              supplier.defaultMarginPercent
            );
            return {
              variantSku: v.variantSku.toUpperCase(),
              packLabel: v.packLabel,
              sizeSpec: v.sizeSpec ?? null,
              unitsPerPack: v.unitsPerPack,
              moqPacks: v.moqPacks,
              supplierPrice: v.supplierPrice,
              baseBuyerPrice: marginPricing.baseBuyerPrice,
              mrp: v.mrp ?? null,
              weightGrams: v.weightGrams,
              lengthCm: v.lengthCm,
              breadthCm: v.breadthCm,
              heightCm: v.heightCm,
              stockPacks: v.stockPacks,
              pricingSlabs: {
                create: marginPricing.slabs,
              },
            };
          }),
        },
      },
      include: {
        variants: { include: { pricingSlabs: true } },
      },
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    console.error("Create supplier product error:", err);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}
