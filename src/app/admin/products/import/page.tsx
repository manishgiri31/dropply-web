"use client";

import { useEffect, useState } from "react";
import { Globe, ImagePlus, Loader2, UploadCloud } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
  hsnDefault: string;
}

interface ScrapedPreviewRow {
  selected: boolean;
  sku: string;
  name: string;
  description: string;
  price: number;
  mrp?: number;
  material?: string;
  finish?: string;
  weightGrams?: number;
  images: string[];
  sourceUrl: string;
}

export default function AdminBulkImportPage() {
  const [activeTab, setActiveTab] = useState<"scraper" | "excel">("scraper");

  // Excel / CSV state
  const [file, setFile] = useState<File | null>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [forceDropplyBrand, setForceDropplyBrand] = useState(true);
  const [autoGenerateSku, setAutoGenerateSku] = useState(true);
  const [skuPrefix, setSkuPrefix] = useState("DR");
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<{
    imported: number;
    imagesUploaded?: number;
    totalRows: number;
    errors: string[];
  } | null>(null);

  // Multi-page URL scraper state
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [startPage, setStartPage] = useState(1);
  const [endPage, setEndPage] = useState(3);
  const [hsnCode, setHsnCode] = useState("8302");
  const [gstRate, setGstRate] = useState(18);
  const [fallbackPrice, setFallbackPrice] = useState(250);
  const [followProductPages, setFollowProductPages] = useState(false);
  const [scraping, setScraping] = useState(false);
  const [importingScraped, setImportingScraped] = useState(false);
  const [previewRows, setPreviewRows] = useState<ScrapedPreviewRow[]>([]);
  const [scrapeWarnings, setScrapeWarnings] = useState<string[]>([]);
  const [scrapeResult, setScrapeResult] = useState<{
    imported: number;
    imagesUploaded: number;
    totalRows: number;
    errors: string[];
  } | null>(null);

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.categories)) {
          setCategories(data.categories);
          if (data.categories.length > 0) {
            setSelectedCategoryId(data.categories[0].id);
            if (data.categories[0].hsnDefault) {
              setHsnCode(data.categories[0].hsnDefault);
            }
          }
        }
      })
      .catch(() => {});
  }, []);

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("forceDropplyBrand", String(forceDropplyBrand));
      fd.append("autoGenerateSku", String(autoGenerateSku));
      fd.append("skuPrefix", skuPrefix.trim() || "DR");
      for (const img of imageFiles) {
        fd.append("imageFiles", img);
      }

      const res = await fetch("/api/admin/products", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Import failed", data.error || "Invalid Excel/CSV schema");
        return;
      }
      setResult(data);
      toast.success(
        "Bulk Import Completed",
        `${data.imported} SKUs upserted${
          typeof data.imagesUploaded === "number"
            ? `, ${data.imagesUploaded} images uploaded to R2`
            : ""
        }.`
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleScrapePreview(e: React.FormEvent) {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setScraping(true);
    setScrapeResult(null);
    setScrapeWarnings([]);
    try {
      const res = await fetch("/api/admin/products/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "preview",
          urlInput: urlInput.trim(),
          startPage,
          endPage,
          followProductPages,
          maxProducts: 150,
          fallbackPrice,
          skuPrefix: skuPrefix.trim() || "DR",
          hsnCode: hsnCode.trim() || "8302",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Scrape failed", data.error || "Could not fetch pages");
        return;
      }
      const rows: ScrapedPreviewRow[] = (data.products || []).map(
        (p: Omit<ScrapedPreviewRow, "selected">) => ({
          ...p,
          selected: true,
        })
      );
      setPreviewRows(rows);
      setScrapeWarnings(data.warnings || []);
      toast.success(
        "Pages Scanned",
        `Found ${rows.length} product(s) across ${data.pagesScanned} page(s).`
      );
    } finally {
      setScraping(false);
    }
  }

  async function handleImportScraped() {
    const selected = previewRows.filter((r) => r.selected && r.price > 0 && r.name.trim());
    if (selected.length === 0) {
      toast.error("Nothing selected", "Select at least one product with a valid price.");
      return;
    }
    setImportingScraped(true);
    try {
      const res = await fetch("/api/admin/products/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "import",
          categoryId: selectedCategoryId || undefined,
          hsnCode: hsnCode.trim() || "8302",
          gstRate,
          skuPrefix: skuPrefix.trim() || "DR",
          products: selected.map((r) => ({
            sku: r.sku,
            name: r.name,
            description: r.description,
            price: Number(r.price),
            mrp: r.mrp,
            material: r.material,
            finish: r.finish,
            weightGrams: r.weightGrams,
            images: r.images,
            sourceUrl: r.sourceUrl,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Import failed", data.error || "Failed to import scraped products");
        return;
      }
      setScrapeResult(data);
      toast.success(
        "Server Import Complete",
        `${data.imported} Dropply products saved & ${data.imagesUploaded} images uploaded to R2.`
      );
    } finally {
      setImportingScraped(false);
    }
  }

  return (
    <AdminShell activeKey="import">
      <PageHeader
        title="Server-Side Catalog Importer & Multi-Page Scraper"
        description="Fetch products across multiple pages on the server, rebrand as Dropply with DR-XX SKUs, and upload images directly to Cloudflare R2."
      />

      <div className="mb-6 flex gap-2 border-b border-neutral-200 pb-3">
        <Button
          type="button"
          variant={activeTab === "scraper" ? "primary" : "outline"}
          onClick={() => setActiveTab("scraper")}
        >
          <Globe className="mr-2 h-4 w-4" />
          Multi-Page URL Scraper
        </Button>
        <Button
          type="button"
          variant={activeTab === "excel" ? "primary" : "outline"}
          onClick={() => setActiveTab("excel")}
        >
          <UploadCloud className="mr-2 h-4 w-4" />
          Excel / CSV + Local Images
        </Button>
      </div>

      {activeTab === "scraper" ? (
        <div className="space-y-6">
          <Card className="p-6 space-y-5">
            <form onSubmit={handleScrapePreview} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-900 mb-1">
                  Source Page URL(s) or Paginated Template
                </label>
                <textarea
                  rows={3}
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder={`Examples:\nhttps://supplier.com/collections/hinges/products.json?page={page}&limit=250\nhttps://supplier.com/category/door-hardware?page={page}\nOr paste multiple page URLs, one per line`}
                  className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-neutral-900"
                  required
                />
                <p className="mt-1 text-xs text-neutral-500">
                  Tip: Use <code className="font-mono">{`{page}`}</code> for multi-page scraping. Shopify stores work fastest with <code className="font-mono">/products.json?page={`{page}`}&amp;limit=250</code>.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Start Page
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={startPage}
                    onChange={(e) => setStartPage(Number(e.target.value) || 1)}
                    className="w-full rounded-md border border-neutral-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    End Page
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={endPage}
                    onChange={(e) => setEndPage(Number(e.target.value) || 1)}
                    className="w-full rounded-md border border-neutral-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    SKU Prefix
                  </label>
                  <input
                    type="text"
                    value={skuPrefix}
                    onChange={(e) => setSkuPrefix(e.target.value.toUpperCase())}
                    maxLength={12}
                    className="w-full rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    HSN Code
                  </label>
                  <input
                    type="text"
                    value={hsnCode}
                    onChange={(e) => setHsnCode(e.target.value)}
                    className="w-full rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    GST %
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={28}
                    value={gstRate}
                    onChange={(e) => setGstRate(Number(e.target.value) || 18)}
                    className="w-full rounded-md border border-neutral-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Fallback Price (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={fallbackPrice}
                    onChange={(e) => setFallbackPrice(Number(e.target.value) || 0)}
                    className="w-full rounded-md border border-neutral-300 px-3 py-1.5 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex flex-wrap items-center gap-5">
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={followProductPages}
                      onChange={(e) => setFollowProductPages(e.target.checked)}
                      className="rounded border-neutral-300"
                    />
                    <span>Crawl individual product links on each page (slower, gets full descriptions &amp; gallery)</span>
                  </label>

                  {categories.length > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-neutral-700">Target Category:</span>
                      <select
                        value={selectedCategoryId}
                        onChange={(e) => {
                          const cat = categories.find((c) => c.id === e.target.value);
                          setSelectedCategoryId(e.target.value);
                          if (cat?.hsnDefault) setHsnCode(cat.hsnDefault);
                        }}
                        className="rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-xs"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} (HSN {c.hsnDefault})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <Button type="submit" disabled={scraping || !urlInput.trim()}>
                  {scraping ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Scanning Pages on Server...
                    </>
                  ) : (
                    "Fetch & Preview Products"
                  )}
                </Button>
              </div>
            </form>

            {scrapeWarnings.length > 0 && (
              <div className="rounded bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800 whitespace-pre-wrap">
                {scrapeWarnings.join("\n")}
              </div>
            )}
          </Card>

          {previewRows.length > 0 && (
            <Card className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-neutral-900">
                    Scraped Products Preview ({previewRows.filter((r) => r.selected).length} /{" "}
                    {previewRows.length} selected)
                  </h3>
                  <p className="text-xs text-neutral-500">
                    All imported products will be branded as <strong>Dropply</strong> with{" "}
                    <code className="font-mono">{skuPrefix || "DR"}-XX</code> SKUs and images uploaded to R2.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setPreviewRows((prev) =>
                        prev.map((r) => ({ ...r, selected: !prev.every((x) => x.selected) }))
                      )
                    }
                  >
                    {previewRows.every((r) => r.selected) ? "Deselect All" : "Select All"}
                  </Button>
                  <Button
                    type="button"
                    disabled={importingScraped}
                    onClick={handleImportScraped}
                  >
                    {importingScraped ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Uploading Images to R2 &amp; Saving...
                      </>
                    ) : (
                      `Import ${previewRows.filter((r) => r.selected).length} Selected to Dropply`
                    )}
                  </Button>
                </div>
              </div>

              <div className="overflow-x-auto border border-neutral-200 rounded-md">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 text-neutral-700 border-b border-neutral-200">
                    <tr>
                      <th className="p-2.5 w-8">Use</th>
                      <th className="p-2.5 w-14">Image</th>
                      <th className="p-2.5 w-40">Dropply SKU</th>
                      <th className="p-2.5">Product Name</th>
                      <th className="p-2.5 w-28">Supplier ₹</th>
                      <th className="p-2.5 w-20">Photos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {previewRows.map((row, idx) => (
                      <tr key={`${row.sku}-${idx}`} className={!row.selected ? "opacity-50" : ""}>
                        <td className="p-2.5">
                          <input
                            type="checkbox"
                            checked={row.selected}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setPreviewRows((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, selected: checked } : item
                                )
                              );
                            }}
                          />
                        </td>
                        <td className="p-2.5">
                          {row.images[0] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={row.images[0]}
                              alt={row.name}
                              className="h-10 w-10 rounded object-cover border border-neutral-200"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded bg-neutral-100 flex items-center justify-center text-[10px] text-neutral-400">
                              None
                            </div>
                          )}
                        </td>
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={row.sku}
                            onChange={(e) => {
                              const val = e.target.value.toUpperCase();
                              setPreviewRows((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, sku: val } : item))
                              );
                            }}
                            className="w-full rounded border border-neutral-300 px-2 py-1 font-mono text-xs"
                          />
                        </td>
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={row.name}
                            onChange={(e) => {
                              const val = e.target.value;
                              setPreviewRows((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, name: val } : item))
                              );
                            }}
                            className="w-full rounded border border-neutral-300 px-2 py-1 text-xs"
                          />
                        </td>
                        <td className="p-2.5">
                          <input
                            type="number"
                            min={1}
                            value={row.price}
                            onChange={(e) => {
                              const val = Number(e.target.value) || 0;
                              setPreviewRows((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, price: val } : item))
                              );
                            }}
                            className="w-full rounded border border-neutral-300 px-2 py-1 text-xs"
                          />
                        </td>
                        <td className="p-2.5 text-neutral-600">{row.images.length}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {scrapeResult && (
                <div className="rounded bg-neutral-50 p-4 text-xs font-mono border border-neutral-200 space-y-1">
                  <div>
                    Imported {scrapeResult.imported} / {scrapeResult.totalRows} products · Uploaded{" "}
                    {scrapeResult.imagesUploaded} image(s) to R2 CDN.
                  </div>
                  {scrapeResult.errors.length > 0 && (
                    <div className="mt-2 text-red-600 whitespace-pre-wrap">
                      {scrapeResult.errors.join("\n")}
                    </div>
                  )}
                </div>
              )}
            </Card>
          )}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-6 lg:col-span-2 space-y-5">
            <form onSubmit={handleImport} className="space-y-5">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-neutral-300 p-8 text-center hover:bg-neutral-50">
                <UploadCloud className="h-8 w-8 text-neutral-400" />
                <span className="mt-2 text-sm font-medium text-neutral-900">
                  {file ? file.name : "Select .xlsx or .csv catalog file"}
                </span>
                <span className="mt-1 text-xs text-neutral-500">
                  Required: name, supplierPrice. Optional: sku, imageUrl, imageFile, hsnCode, gstRate, brand, material, finish, description
                </span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </label>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-neutral-300 p-5 text-center hover:bg-neutral-50">
                <ImagePlus className="h-6 w-6 text-neutral-400" />
                <span className="mt-2 text-sm font-medium text-neutral-900">
                  {imageFiles.length > 0
                    ? `${imageFiles.length} local product image(s) selected`
                    : "Optional: Upload local product images (matched by SKU or imageFile column)"}
                </span>
                <span className="mt-1 text-xs text-neutral-500">
                  Name files like DR-8302-001.jpg or DR-8302-001-1.png — or pass external URLs in the imageUrl column.
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => setImageFiles(Array.from(e.target.files || []))}
                />
              </label>

              <div className="grid gap-4 rounded-md border border-neutral-200 bg-neutral-50/70 p-4 sm:grid-cols-2">
                <label className="flex items-start gap-2.5 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={forceDropplyBrand}
                    onChange={(e) => setForceDropplyBrand(e.target.checked)}
                    className="mt-1 rounded border-neutral-300"
                  />
                  <span>
                    <span className="font-medium text-neutral-900 block">Rebrand as Dropply</span>
                    <span className="text-xs text-neutral-500">
                      Sets product brand to &quot;Dropply&quot; for every imported row.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoGenerateSku}
                    onChange={(e) => setAutoGenerateSku(e.target.checked)}
                    className="mt-1 rounded border-neutral-300"
                  />
                  <span>
                    <span className="font-medium text-neutral-900 block">Auto-prefix DR-XX SKUs</span>
                    <span className="text-xs text-neutral-500">
                      Generates {skuPrefix || "DR"}-HSN-001 when SKU is blank or prefixes non-DR codes.
                    </span>
                  </span>
                </label>

                <div className="sm:col-span-2 flex items-center gap-3">
                  <label className="text-xs font-medium text-neutral-700" htmlFor="skuPrefixInput">
                    SKU Prefix:
                  </label>
                  <input
                    id="skuPrefixInput"
                    type="text"
                    value={skuPrefix}
                    onChange={(e) => setSkuPrefix(e.target.value.toUpperCase())}
                    placeholder="DR"
                    maxLength={12}
                    className="w-28 rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-mono uppercase"
                  />
                </div>
              </div>

              <Button type="submit" disabled={!file || uploading} className="w-full">
                {uploading ? "Importing SKUs & Uploading Images to R2..." : "Run Server-Side Bulk Import"}
              </Button>
            </form>

            {result && (
              <div className="rounded bg-neutral-50 p-4 text-xs font-mono border border-neutral-200 space-y-1">
                <div>
                  Imported {result.imported} / {result.totalRows} rows
                  {typeof result.imagesUploaded === "number"
                    ? ` · Uploaded ${result.imagesUploaded} image(s) to R2 CDN`
                    : ""}
                  .
                </div>
                {result.errors.length > 0 && (
                  <div className="mt-2 text-red-600 whitespace-pre-wrap">
                    {result.errors.join("\n")}
                  </div>
                )}
              </div>
            )}
          </Card>

          <Card className="p-5 space-y-3 h-fit">
            <h3 className="text-sm font-semibold text-neutral-900">Supported Columns</h3>
            <ul className="space-y-1.5 text-xs text-neutral-600">
              <li><code className="font-mono text-neutral-900">name</code> (required): Product title</li>
              <li><code className="font-mono text-neutral-900">supplierPrice</code> (required): Wholesale cost</li>
              <li><code className="font-mono text-neutral-900">sku</code>: Optional, auto-generates DR-XXXX-001</li>
              <li><code className="font-mono text-neutral-900">imageUrl</code>: Single URL or multiple separated by <code className="font-mono">|</code></li>
              <li><code className="font-mono text-neutral-900">imageFile</code>: Filename(s) from the image selector</li>
              <li><code className="font-mono text-neutral-900">hsnCode</code>, <code className="font-mono text-neutral-900">gstRate</code>, <code className="font-mono text-neutral-900">categorySlug</code></li>
              <li><code className="font-mono text-neutral-900">packLabel</code>, <code className="font-mono text-neutral-900">unitsPerPack</code>, <code className="font-mono text-neutral-900">moqPacks</code>, <code className="font-mono text-neutral-900">weightGrams</code>, <code className="font-mono text-neutral-900">stockPacks</code></li>
              <li><code className="font-mono text-neutral-900">material</code>, <code className="font-mono text-neutral-900">finish</code>, <code className="font-mono text-neutral-900">description</code>, <code className="font-mono text-neutral-900">mrp</code></li>
            </ul>
          </Card>
        </div>
      )}
    </AdminShell>
  );
}
