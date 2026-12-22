import "dotenv/config";
import { prisma } from "../src/lib/db/prisma";
import { generateDefaultMarginPricing } from "../src/lib/pricing/slab";
import { uploadProductImage } from "../src/lib/storage/r2";
import { resolveOrCreateDefaultSupplier } from "../src/lib/db/default-supplier";
import {
  assertPublicHttpUrl,
  buildPaginatedUrls,
  scrapeMultiPageProducts,
} from "../src/lib/scraper/extract-products";

function getArg(name: string, fallback = ""): string {
  const prefix = `--${name}=`;
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : fallback;
}

function hasFlag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

function autoMatchCategory<T extends { id: string; slug: string; hsnDefault: string | null }>(
  text: string,
  categories: T[],
  fallbackCat: T
): T {
  const hay = text.toLowerCase();
  const rules: Array<{ slug: string; re: RegExp }> = [
    {
      slug: "screws-bolts-fasteners",
      re: /\b(screw|screws|bolt|bolts|nut|nuts|washer|anchor|fastener|nail|rivet|stud)\b/i,
    },
    {
      slug: "plywood-laminate-boards",
      re: /\b(plywood|ply|mdf|hdf|blockboard|laminate|veneer|sunmica|board|particle\s*board)\b/i,
    },
    {
      slug: "plastic-pvc-sanitaryware",
      re: /\b(cistern|toilet|seat\s*cover|wash\s*basin|sanitary|soap\s*dispenser|towel\s*rail|ptmt|pvc\s*pipe|flush\s*tank|urinal)\b/i,
    },
    {
      slug: "taps-valves-plumbing-fittings",
      re: /\b(tap|taps|faucet|mixer|bib\s*cock|angle\s*valve|ball\s*valve|pillar\s*cock|shower|valve|plumbing|diverter|health\s*faucet)\b/i,
    },
    {
      slug: "architectural-furniture-hardware",
      re: /\b(hinge|hinges|lock|locks|handle|handles|aldrop|tower\s*bolt|door\s*closer|drawer|channel|telescopic|knob|stopper|latch|cabinet|mortise)\b/i,
    },
  ];

  for (const rule of rules) {
    if (rule.re.test(hay)) {
      const matched = categories.find((c) => c.slug === rule.slug);
      if (matched) return matched;
    }
  }
  return fallbackCat;
}

async function main() {
  const urlInput = getArg("url");
  if (!urlInput) {
    console.error(
      'Usage: npx tsx scripts/scrape-import.ts --url="https://site.com/products.json?page={page}&limit=250" [--start=1] [--end=5] [--prefix=DR] [--hsn=8302] [--gst=18] [--category=slug] [--fallback-price=250] [--limit=150] [--follow] [--dry-run]'
    );
    process.exit(1);
  }

  const startPage = Number(getArg("start", "1")) || 1;
  const endPage = Number(getArg("end", String(startPage))) || startPage;
  const skuPrefix =
    getArg("prefix", "DR")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, "") || "DR";
  const hsnCode = getArg("hsn", "8302").trim() || "8302";
  const gstRate = Number(getArg("gst", "18")) || 18;
  const categorySlug = getArg("category", "").trim();
  const fallbackPrice = Number(getArg("fallback-price", "0")) || 0;
  const maxProducts = Number(getArg("limit", "150")) || 150;
  const followProductPages = hasFlag("follow");
  const dryRun = hasFlag("dry-run");

  const urls = buildPaginatedUrls(urlInput, startPage, endPage);
  urls.forEach(assertPublicHttpUrl);

  console.log(`Scanning ${urls.length} page(s)...`);
  const { products, pagesScanned, warnings } = await scrapeMultiPageProducts({
    urls,
    followProductPages,
    maxProducts,
    fallbackPrice,
  });

  console.log(`Scanned ${pagesScanned} page(s), found ${products.length} product(s).`);
  if (warnings.length > 0) {
    console.warn("Warnings:", warnings.join("\n"));
  }

  if (dryRun) {
    const hsnPart = hsnCode.replace(/[^A-Z0-9]/gi, "").slice(0, 4) || "8302";
    products.forEach((p, idx) => {
      const sku = `${skuPrefix}-${hsnPart}-${String(idx + 1).padStart(3, "0")}`;
      console.log(`[DRY RUN] ${sku} | Dropply | ${p.name} | ₹${p.price} | imgs=${p.images.length}`);
    });
    return;
  }

  const categories = await prisma.category.findMany();
  const supplier = await resolveOrCreateDefaultSupplier();

  const targetCat =
    categories.find((c) => c.slug === categorySlug) ||
    categories.find((c) => c.hsnDefault === hsnCode) ||
    categories[0];

  if (!targetCat) {
    throw new Error("At least one category must exist in DB.");
  }

  const margin = supplier.defaultMarginPercent || 12;
  const forceCategory = Boolean(categorySlug);

  let imported = 0;
  let imagesUploaded = 0;
  const catCounters = new Map<string, number>();

  for (const item of products) {
    if (item.price <= 0) {
      console.warn(`Skipping "${item.name}" (no valid price; pass --fallback-price=250)`);
      continue;
    }

    const rowCat = forceCategory
      ? targetCat
      : autoMatchCategory(
          `${item.name} ${item.categoryHint || ""} ${item.description || ""}`,
          categories,
          targetCat
        );
    const rowHsn = (forceCategory ? hsnCode : rowCat.hsnDefault || hsnCode).trim();
    const hsnPart = rowHsn.replace(/[^A-Z0-9]/gi, "").slice(0, 4) || "8302";
    const nextSeq = (catCounters.get(hsnPart) || 0) + 1;
    catCounters.set(hsnPart, nextSeq);

    const sku = `${skuPrefix}-${hsnPart}-${String(nextSeq).padStart(3, "0")}`;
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
        const res = await fetch(rawUrl, {
          signal: AbortSignal.timeout(10000),
          headers: { "User-Agent": "DropplyImporter/1.0" },
        });
        if (!res.ok) continue;
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.byteLength === 0 || buf.byteLength > 10 * 1024 * 1024) continue;

        const baseKey = `products/${sku.toLowerCase()}/${stamp}-${imgIdx}`;
        const uploaded = await uploadProductImage(buf, {
          orig: `${baseKey}-orig.webp`,
          med: `${baseKey}-med.webp`,
          thumb: `${baseKey}-thumb.webp`,
        });

        uploadedRecords.push({
          imageUrl: uploaded.original.url,
          mediumUrl: uploaded.medium.url,
          thumbnailUrl: uploaded.thumbnail.url,
          key: uploaded.original.key,
          fileName: rawUrl.split("/").pop()?.split("?")[0] || `${sku.toLowerCase()}.webp`,
          fileSize: uploaded.original.size,
          mimeType: "image/webp",
        });
        imagesUploaded++;
      } catch (err) {
        console.warn(`${sku}: image upload failed (${err instanceof Error ? err.message : "err"})`);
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

    await prisma.product.upsert({
      where: { sku },
      update: {
        name: item.name,
        description: item.description || undefined,
        hsnCode: rowHsn,
        gstRate,
        brand: "Dropply",
        material: item.material || "Standard",
        finish: item.finish || undefined,
        mrp: item.mrp && item.mrp > 0 ? item.mrp : undefined,
        categoryId: rowCat.id,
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
        name: item.name,
        description: item.description || undefined,
        hsnCode: rowHsn,
        gstRate,
        brand: "Dropply",
        material: item.material || "Standard",
        finish: item.finish || undefined,
        mrp: item.mrp && item.mrp > 0 ? item.mrp : undefined,
        images: imageUrls,
        categoryId: rowCat.id,
        supplierId: supplier.id,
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
    console.log(`[${imported}] Imported ${sku} (${rowCat.slug}) — ${item.name} (${imageUrls.length} R2 imgs)`);
  }

  console.log(`\nDone! Imported ${imported} products, uploaded ${imagesUploaded} images to R2.`);
}

main()
  .catch((err) => {
    console.error("Scrape import error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
