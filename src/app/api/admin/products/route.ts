import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import { generateDefaultMarginPricing } from "@/lib/pricing/slab";

export async function GET() {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const products = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      category: { select: { id: true, name: true, hsnDefault: true } },
      supplier: { select: { id: true, firmName: true, supplierCode: true } },
      variants: { orderBy: { baseBuyerPrice: "asc" } },
    },
    take: 200,
  });

  return NextResponse.json({ products });
}

export async function POST(req: NextRequest) {
  const guard = await requireAuth(["ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const contentType = req.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      const body = await req.json();
      const sku = String(body.sku || "").trim();
      const name = String(body.name || "").trim();
      const categoryId = String(body.categoryId || "").trim();
      const hsnCode = String(body.hsnCode || "8302").trim();
      const gstRate = Number(body.gstRate || 18);
      const supplierPrice = Number(body.supplierPrice || 0);
      const baseBuyerPrice = Number(body.baseBuyerPrice || 0);
      const packLabel = String(body.packLabel || "Master Box of 10 Pcs").trim();
      const moqPacks = Math.max(1, Number(body.moqPacks || 1));
      const unitsPerPack = Math.max(1, Number(body.unitsPerPack || 10));
      const weightGrams = Math.max(50, Number(body.weightGrams || 1000));
      const stockPacks = Math.max(0, Number(body.stockPacks || 0));
      const images: string[] = Array.isArray(body.images)
        ? body.images.filter((u: unknown): u is string => typeof u === "string" && u.trim().length > 0)
        : [];

      if (!sku || !name || !categoryId || baseBuyerPrice <= 0) {
        return NextResponse.json(
          { error: "sku, name, categoryId, and positive baseBuyerPrice are required" },
          { status: 400 }
        );
      }

      const supplier =
        (body.supplierId
          ? await prisma.supplier.findUnique({ where: { id: String(body.supplierId) } })
          : null) || (await prisma.supplier.findFirst({ orderBy: { createdAt: "asc" } }));

      if (!supplier) {
        return NextResponse.json(
          { error: "At least one supplier must exist before creating products" },
          { status: 400 }
        );
      }

      const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const slug = `${slugBase}-${sku.toLowerCase().replace(/[^a-z0-9-]+/g, "")}`;
      const effectiveSupplierPrice = supplierPrice > 0 ? supplierPrice : baseBuyerPrice * 0.85;
      const pricing = generateDefaultMarginPricing(effectiveSupplierPrice, supplier.defaultMarginPercent || 12);

      const product = await prisma.product.create({
        data: {
          sku,
          slug,
          name,
          brand: body.brand ? String(body.brand).trim() : "Dropply Trade",
          description: body.description ? String(body.description).trim() : null,
          hsnCode,
          gstRate,
          material: body.material ? String(body.material).trim() : null,
          finish: body.finish ? String(body.finish).trim() : null,
          images,
          categoryId,
          supplierId: supplier.id,
          variants: {
            create: {
              variantSku: `${sku}-BX1`,
              packLabel,
              sizeSpec: body.sizeSpec ? String(body.sizeSpec).trim() : null,
              unitsPerPack,
              moqPacks,
              supplierPrice: effectiveSupplierPrice,
              baseBuyerPrice,
              weightGrams,
              stockPacks,
              pricingSlabs: {
                create: pricing.slabs.map((s) => ({
                  minPacks: s.minPacks,
                  maxPacks: s.maxPacks,
                  buyerUnitPrice:
                    s.minPacks === 1
                      ? baseBuyerPrice
                      : Math.round(baseBuyerPrice * (s.buyerUnitPrice / pricing.baseBuyerPrice) * 100) / 100,
                })),
              },
            },
          },
        },
        include: {
          category: { select: { id: true, name: true, hsnDefault: true } },
          supplier: { select: { id: true, firmName: true, supplierCode: true } },
          variants: { include: { pricingSlabs: true } },
        },
      });

      return NextResponse.json({ ok: true, product }, { status: 201 });
    } catch (err) {
      console.error("Create single product error:", err);
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Failed to create product" },
        { status: 500 }
      );
    }
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const defaultSupplierId = String(formData.get("supplierId") || "");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Excel/CSV file is required" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const firstSheet = workbook.SheetNames[0];
    if (!firstSheet) {
      return NextResponse.json({ error: "Empty workbook" }, { status: 400 });
    }

    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[firstSheet]);
    const categories = await prisma.category.findMany();
    const suppliers = await prisma.supplier.findMany({ select: { id: true, defaultMarginPercent: true } });
    const fallbackCat = categories[0];
    const fallbackSupplier = suppliers.find((s) => s.id === defaultSupplierId) || suppliers[0];

    if (!fallbackCat || !fallbackSupplier) {
      return NextResponse.json(
        { error: "At least one category and one supplier must exist before importing SKUs" },
        { status: 400 }
      );
    }

    let imported = 0;
    const errors: string[] = [];

    for (const [idx, row] of rows.entries()) {
      const sku = String(row.sku || row.SKU || "").trim();
      const name = String(row.name || row.Name || "").trim();
      const hsnCode = String(row.hsnCode || row.HSN || fallbackCat.hsnDefault || "8302").trim();
      const gstRate = Number(row.gstRate || row.GST || 18);
      const supplierPrice = Number(row.supplierPrice || row.Rate || 0);
      const weightGrams = Number(row.weightGrams || row.Weight || 1000);
      const packLabel = String(row.packLabel || "Master Box of 10 Pcs").trim();

      if (!sku || !name || supplierPrice <= 0) {
        errors.push(`Row ${idx + 2}: missing sku, name, or valid supplierPrice`);
        continue;
      }

      const cat =
        categories.find(
          (c) =>
            c.slug === String(row.categorySlug || "").trim() ||
            c.hsnDefault === hsnCode
        ) || fallbackCat;

      const margin = fallbackSupplier.defaultMarginPercent || 12;
      const pricing = generateDefaultMarginPricing(supplierPrice, margin);
      const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${sku.toLowerCase()}`;

      await prisma.product.upsert({
        where: { sku },
        update: { name, hsnCode, gstRate, categoryId: cat.id },
        create: {
          sku,
          slug,
          name,
          hsnCode,
          gstRate,
          brand: String(row.brand || "Dropply Trade").trim(),
          material: String(row.material || "Standard").trim(),
          categoryId: cat.id,
          supplierId: fallbackSupplier.id,
          variants: {
            create: {
              variantSku: `${sku}-BX1`,
              packLabel,
              unitsPerPack: Number(row.unitsPerPack || 10),
              moqPacks: Number(row.moqPacks || 1),
              supplierPrice,
              baseBuyerPrice: pricing.baseBuyerPrice,
              weightGrams,
              stockPacks: Number(row.stockPacks || 50),
              pricingSlabs: { create: pricing.slabs },
            },
          },
        },
      });
      imported++;
    }

    return NextResponse.json({ ok: true, imported, totalRows: rows.length, errors });
  } catch (err) {
    console.error("Bulk Excel import error:", err);
    return NextResponse.json({ error: "Import failed" }, { status: 500 });
  }
}
