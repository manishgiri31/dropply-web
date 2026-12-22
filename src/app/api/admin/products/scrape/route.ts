import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import { generateDefaultMarginPricing } from "@/lib/pricing/slab";
import { uploadProductImage } from "@/lib/storage/r2";
import {
  assertPublicHttpUrl,
  buildPaginatedUrls,
  scrapeMultiPageProducts,
} from "@/lib/scraper/extract-products";

const previewSchema = z.object({
  mode: z.literal("preview"),
  urlInput: z.string().min(4),
  startPage: z.number().int().min(1).max(100).default(1),
  endPage: z.number().int().min(1).max(100).default(1),
  followProductPages: z.boolean().default(false),
  maxProducts: z.number().int().min(1).max(300).default(100),
  fallbackPrice: z.number().min(0).default(0),
  skuPrefix: z.string().default("DR"),
  hsnCode: z.string().default("8302"),
});

const importItemSchema = z.object({
  sku: z.string().min(2),
  name: z.string().min(2),
  description: z.string().optional(),
  price: z.number().positive(),
  mrp: z.number().optional(),
  material: z.string().optional(),
  finish: z.string().optional(),
  weightGrams: z.number().optional(),
  images: z.array(z.string().url()).default([]),
  sourceUrl: z.string().optional(),
});

const importSchema = z.object({
  mode: z.literal("import"),
  categoryId: z.string().optional(),
  supplierId: z.string().optional(),
  hsnCode: z.string().default("8302"),
  gstRate: z.number().min(0).max(28).default(18),
  skuPrefix: z.string().default("DR"),
  products: z.array(importItemSchema).min(1).max(300),
});

export async function POST(req: NextRequest) {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const mode = (body as { mode?: string })?.mode;

  if (mode === "preview") {
    const parsed = previewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid scrape parameters", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const {
      urlInput,
      startPage,
      endPage,
      followProductPages,
      maxProducts,
      fallbackPrice,
      skuPrefix,
      hsnCode,
    } = parsed.data;

    let urls: string[];
    try {
      urls = buildPaginatedUrls(urlInput, startPage, endPage);
      urls.forEach(assertPublicHttpUrl);
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Invalid URL(s)" },
        { status: 400 }
      );
    }

    if (urls.length === 0) {
      return NextResponse.json({ error: "No valid URLs provided" }, { status: 400 });
    }

    const { products, pagesScanned, warnings } = await scrapeMultiPageProducts({
      urls,
      followProductPages,
      maxProducts,
      fallbackPrice,
    });

    const cleanPrefix =
      skuPrefix.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "") || "DR";
    const hsnPart = hsnCode.replace(/[^A-Z0-9]/gi, "").slice(0, 4) || "8302";

    const previewProducts = products.map((p, idx) => ({
      ...p,
      sku: `${cleanPrefix}-${hsnPart}-${String(idx + 1).padStart(3, "0")}`,
      brand: "Dropply",
    }));

    return NextResponse.json({
      ok: true,
      pagesScanned,
      products: previewProducts,
      warnings,
    });
  }

  if (mode === "import") {
    const parsed = importSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid import payload", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const { categoryId, supplierId, hsnCode, gstRate, skuPrefix, products } = parsed.data;
    const cleanPrefix =
      skuPrefix.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "") || "DR";

    const categories = await prisma.category.findMany();
    const suppliers = await prisma.supplier.findMany({
      select: { id: true, defaultMarginPercent: true },
    });

    const targetCat =
      categories.find((c) => c.id === categoryId) ||
      categories.find((c) => c.hsnDefault === hsnCode) ||
      categories[0];

    const targetSupplier =
      suppliers.find((s) => s.id === supplierId) || suppliers[0];

    if (!targetCat || !targetSupplier) {
      return NextResponse.json(
        { error: "At least one category and one supplier must exist before importing" },
        { status: 400 }
      );
    }

    let imported = 0;
    let imagesUploaded = 0;
    const errors: string[] = [];
    const margin = targetSupplier.defaultMarginPercent || 12;

    for (const [idx, item] of products.entries()) {
      const rawSku = item.sku.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
      const sku = rawSku.startsWith(`${cleanPrefix}-`)
        ? rawSku
        : `${cleanPrefix}-${rawSku || String(idx + 1).padStart(3, "0")}`;

      const uploadedRecords: Array<{
        imageUrl: string;
        mediumUrl: string;
        thumbnailUrl: string;
        key: string;
        fileName: string;
        fileSize: number;
        mimeType: string;
      }> = [];

      const stamp = Date.now().toString(36);
      for (const [imgIdx, rawUrl] of item.images.slice(0, 5).entries()) {
        try {
          assertPublicHttpUrl(rawUrl);
          const imgRes = await fetch(rawUrl, {
            signal: AbortSignal.timeout(10000),
            headers: { "User-Agent": "DropplyImporter/1.0" },
          });
          if (!imgRes.ok) {
            errors.push(`${sku}: image HTTP ${imgRes.status}`);
            continue;
          }
          const ct = imgRes.headers.get("content-type") || "";
          if (!ct.startsWith("image/") && !ct.includes("octet-stream")) {
            errors.push(`${sku}: URL is not an image (${ct})`);
            continue;
          }
          const arrBuf = await imgRes.arrayBuffer();
          if (arrBuf.byteLength === 0 || arrBuf.byteLength > 10 * 1024 * 1024) {
            errors.push(`${sku}: image empty or >10MB`);
            continue;
          }

          const baseKey = `products/${sku.toLowerCase()}/${stamp}-${imgIdx}`;
          const uploaded = await uploadProductImage(Buffer.from(arrBuf), {
            orig: `${baseKey}-orig.webp`,
            med: `${baseKey}-med.webp`,
            thumb: `${baseKey}-thumb.webp`,
          });

          const urlName =
            rawUrl.split("/").pop()?.split("?")[0] || `${sku.toLowerCase()}.webp`;
          uploadedRecords.push({
            imageUrl: uploaded.original.url,
            mediumUrl: uploaded.medium.url,
            thumbnailUrl: uploaded.thumbnail.url,
            key: uploaded.original.key,
            fileName: urlName,
            fileSize: uploaded.original.size,
            mimeType: "image/webp",
          });
          imagesUploaded++;
        } catch (imgErr) {
          errors.push(
            `${sku}: image upload failed (${
              imgErr instanceof Error ? imgErr.message : "unknown error"
            })`
          );
        }
      }

      const imageUrls = uploadedRecords.map((r) => r.mediumUrl || r.imageUrl);
      const pricing = generateDefaultMarginPricing(item.price, margin);
      const slugBase = item.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 70);
      const slug = `${slugBase || "product"}-${sku.toLowerCase()}`;

      try {
        await prisma.product.upsert({
          where: { sku },
          update: {
            name: item.name.trim(),
            description: item.description?.trim() || undefined,
            hsnCode,
            gstRate,
            brand: "Dropply",
            material: item.material?.trim() || "Standard",
            finish: item.finish?.trim() || undefined,
            mrp: item.mrp && item.mrp > 0 ? item.mrp : undefined,
            categoryId: targetCat.id,
            ...(imageUrls.length > 0
              ? {
                  images: imageUrls,
                  productImages: {
                    deleteMany: {},
                    create: uploadedRecords.map((rec, i) => ({
                      ...rec,
                      isPrimary: i === 0,
                      sortOrder: i,
                    })),
                  },
                }
              : {}),
          },
          create: {
            sku,
            slug,
            name: item.name.trim(),
            description: item.description?.trim() || undefined,
            hsnCode,
            gstRate,
            brand: "Dropply",
            material: item.material?.trim() || "Standard",
            finish: item.finish?.trim() || undefined,
            mrp: item.mrp && item.mrp > 0 ? item.mrp : undefined,
            images: imageUrls,
            categoryId: targetCat.id,
            supplierId: targetSupplier.id,
            ...(uploadedRecords.length > 0
              ? {
                  productImages: {
                    create: uploadedRecords.map((rec, i) => ({
                      ...rec,
                      isPrimary: i === 0,
                      sortOrder: i,
                    })),
                  },
                }
              : {}),
            variants: {
              create: {
                variantSku: `${sku}-BX1`,
                packLabel: "Master Box of 10 Pcs",
                unitsPerPack: 10,
                moqPacks: 1,
                supplierPrice: item.price,
                baseBuyerPrice: pricing.baseBuyerPrice,
                weightGrams: item.weightGrams && item.weightGrams > 0 ? item.weightGrams : 1000,
                stockPacks: 50,
                pricingSlabs: { create: pricing.slabs },
              },
            },
          },
        });
        imported++;
      } catch (dbErr) {
        errors.push(
          `${sku}: DB error (${dbErr instanceof Error ? dbErr.message : "upsert failed"})`
        );
      }
    }

    return NextResponse.json({
      ok: true,
      imported,
      imagesUploaded,
      totalRows: products.length,
      errors,
    });
  }

  return NextResponse.json({ error: "Invalid mode; use preview or import" }, { status: 400 });
}
