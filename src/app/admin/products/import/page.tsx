"use client";

import { useState } from "react";
import { ImagePlus, UploadCloud } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

export default function AdminBulkImportPage() {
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

  return (
    <AdminShell activeKey="import">
      <PageHeader
        title="Bulk Catalog Excel / CSV Importer"
        description="Import products directly on the server with automatic Dropply rebranding, DR-XX SKU generation, and R2 image optimization."
      />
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
    </AdminShell>
  );
}
