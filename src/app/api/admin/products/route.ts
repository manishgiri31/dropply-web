import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import { generateDefaultMarginPricing } from "@/lib/pricing/slab";
import { uploadProductImage } from "@/lib/storage/r2";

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
    const forceDropplyBrand = String(formData.get("forceDropplyBrand") ?? "true") !== "false";
    const autoGenerateSku = String(formData.get("autoGenerateSku") ?? "true") !== "false";
    const rawPrefix = String(formData.get("skuPrefix") || "DR")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, "");
    const skuPrefix = rawPrefix || "DR";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Excel/CSV file is required" }, { status: 400 });
    }

    const uploadedImageFiles = formData
      .getAll("imageFiles")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);

    const imageFileMap = new Map<string, File[]>();
    for (const imgFile of uploadedImageFiles) {
      const fullLower = imgFile.name.trim().toLowerCase();
      const baseLower = fullLower.replace(/\.[^.]+$/, "");
      // Also match base names with trailing -1, -2, _1, _2 stripped
      const skuStem = baseLower.replace(/[-_]\d+$/, "");
      for (const key of [fullLower, baseLower, skuStem]) {
        const list = imageFileMap.get(key) || [];
        if (!list.includes(imgFile)) list.push(imgFile);
        imageFileMap.set(key, list);
      }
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
    let imagesUploaded = 0;
    const errors: string[] = [];

    for (const [idx, row] of rows.entries()) {
      const hsnCode = String(row.hsnCode || row.HSN || fallbackCat.hsnDefault || "8302").trim();
      const rawSku = String(row.sku || row.SKU || "").trim().toUpperCase();
      let sku = rawSku;
      if (!sku) {
        const hsnPart = hsnCode.replace(/[^A-Z0-9]/gi, "").slice(0, 4) || "GEN";
        sku = `${skuPrefix}-${hsnPart}-${String(idx + 1).padStart(3, "0")}`;
      } else if (autoGenerateSku && !sku.startsWith(`${skuPrefix}-`)) {
        sku = `${skuPrefix}-${sku.replace(/[^A-Z0-9-]/g, "")}`;
      }

      const name = String(row.name || row.Name || "").trim();
      const gstRate = Number(row.gstRate || row.GST || 18);
      const supplierPrice = Number(row.supplierPrice || row.Rate || 0);
      const weightGrams = Number(row.weightGrams || row.Weight || 1000);
      const packLabel = String(row.packLabel || "Master Box of 10 Pcs").trim();
      const brand = forceDropplyBrand
        ? "Dropply"
        : String(row.brand || row.Brand || "Dropply").trim();
      const material = String(row.material || row.Material || "Standard").trim();
      const finish = row.finish || row.Finish ? String(row.finish || row.Finish).trim() : undefined;
      const description =
        row.description || row.Description
          ? String(row.description || row.Description).trim()
          : undefined;
      const mrpRaw = Number(row.mrp || row.MRP || 0);
      const mrp = Number.isFinite(mrpRaw) && mrpRaw > 0 ? mrpRaw : undefined;

      if (!name || supplierPrice <= 0) {
        errors.push(`Row ${idx + 2}: missing name or valid supplierPrice`);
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

      // Collect image buffers from uploaded imageFiles or external imageUrl/images columns
      const imageCandidates: Array<{ buffer: Buffer; fileName: string; mimeType: string }> = [];

      const matchedLocalFiles = new Set<File>();
      const explicitFileNames = String(row.imageFile || row.imageFilename || "")
        .split(/[|,]/)
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      for (const fname of explicitFileNames) {
        for (const f of imageFileMap.get(fname) || []) matchedLocalFiles.add(f);
      }
      for (const key of [sku.toLowerCase(), rawSku.toLowerCase()].filter(Boolean)) {
        for (const f of imageFileMap.get(key) || []) matchedLocalFiles.add(f);
      }

      for (const f of Array.from(matchedLocalFiles).slice(0, 5)) {
        imageCandidates.push({
          buffer: Buffer.from(await f.arrayBuffer()),
          fileName: f.name,
          mimeType: f.type || "image/webp",
        });
      }

      const rawUrls = String(row.imageUrl || row.imageUrls || row.images || "")
        .split(/[|,]/)
        .map((s) => s.trim())
        .filter((s) => /^https?:\/\//i.test(s));

      for (const url of rawUrls.slice(0, Math.max(0, 5 - imageCandidates.length))) {
        try {
          const imgRes = await fetch(url, {
            signal: AbortSignal.timeout(10000),
            headers: { "User-Agent": "DropplyImporter/1.0" },
          });
          if (!imgRes.ok) {
            errors.push(`Row ${idx + 2} (${sku}): image fetch HTTP ${imgRes.status} for ${url}`);
            continue;
          }
          const ct = imgRes.headers.get("content-type") || "";
          if (!ct.startsWith("image/") && !ct.includes("octet-stream")) {
            errors.push(`Row ${idx + 2} (${sku}): URL is not an image (${ct})`);
            continue;
          }
          const arrBuf = await imgRes.arrayBuffer();
          if (arrBuf.byteLength === 0 || arrBuf.byteLength > 10 * 1024 * 1024) {
            errors.push(`Row ${idx + 2} (${sku}): image empty or exceeds 10MB`);
            continue;
          }
          const urlName = url.split("/").pop()?.split("?")[0] || `${sku.toLowerCase()}.webp`;
          imageCandidates.push({
            buffer: Buffer.from(arrBuf),
            fileName: urlName,
            mimeType: ct || "image/webp",
          });
        } catch (imgErr) {
          errors.push(
            `Row ${idx + 2} (${sku}): image download failed (${
              imgErr instanceof Error ? imgErr.message : "unknown error"
            })`
          );
        }
      }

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
      for (const [imgIdx, candidate] of imageCandidates.entries()) {
        try {
          const baseKey = `products/${sku.toLowerCase()}/${stamp}-${imgIdx}`;
          const uploaded = await uploadProductImage(candidate.buffer, {
            orig: `${baseKey}-orig.webp`,
            med: `${baseKey}-med.webp`,
            thumb: `${baseKey}-thumb.webp`,
          });
          uploadedRecords.push({
            imageUrl: uploaded.original.url,
            mediumUrl: uploaded.medium.url,
            thumbnailUrl: uploaded.thumbnail.url,
            key: uploaded.original.key,
            fileName: candidate.fileName,
            fileSize: uploaded.original.size,
            mimeType: "image/webp",
          });
          imagesUploaded++;
        } catch (upErr) {
          errors.push(
            `Row ${idx + 2} (${sku}): R2 upload failed (${
              upErr instanceof Error ? upErr.message : "R2 error"
            })`
          );
        }
      }

      const imageUrls = uploadedRecords.map((r) => r.mediumUrl || r.imageUrl);

      await prisma.product.upsert({
        where: { sku },
        update: {
          name,
          hsnCode,
          gstRate,
          brand,
          material,
          ...(finish !== undefined ? { finish } : {}),
          ...(description !== undefined ? { description } : {}),
          ...(mrp !== undefined ? { mrp } : {}),
          categoryId: cat.id,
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
          name,
          hsnCode,
          gstRate,
          brand,
          material,
          finish,
          description,
          mrp,
          images: imageUrls,
          categoryId: cat.id,
          supplierId: fallbackSupplier.id,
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

    return NextResponse.json({
      ok: true,
      imported,
      imagesUploaded,
      totalRows: rows.length,
      errors,
    });
  } catch (err) {
    console.error("Bulk Excel import error:", err);
    return NextResponse.json({ error: "Import failed" }, { status: 500 });
  }
}
