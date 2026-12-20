"use client";

import { useState } from "react";
import { UploadCloud } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

export default function AdminBulkImportPage() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<{ imported: number; totalRows: number; errors: string[] } | null>(null);

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/products", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Import failed", data.error || "Invalid Excel/CSV schema");
        return;
      }
      setResult(data);
      toast.success("Bulk Import Completed", `${data.imported} SKUs upserted.`);
    } finally {
      setUploading(false);
    }
  }

  return (
    <AdminShell activeKey="import">
      <PageHeader
        title="Bulk Catalog Excel / CSV Importer"
        description="Upload .xlsx or .csv sheets with columns: sku, name, hsnCode, gstRate, supplierPrice, packLabel, weightGrams, unitsPerPack, stockPacks."
      />
      <Card className="p-6 max-w-xl space-y-4">
        <form onSubmit={handleImport} className="space-y-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-neutral-300 p-8 text-center hover:bg-neutral-50">
            <UploadCloud className="h-8 w-8 text-neutral-400" />
            <span className="mt-2 text-sm font-medium text-neutral-900">
              {file ? file.name : "Select .xlsx or .csv catalog file"}
            </span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
          <Button type="submit" disabled={!file || uploading} className="w-full">
            {uploading ? "Parsing Workbook..." : "Run Bulk SKU Import"}
          </Button>
        </form>
        {result && (
          <div className="rounded bg-neutral-50 p-4 text-xs font-mono">
            <div>
              Imported {result.imported} / {result.totalRows} rows.
            </div>
            {result.errors.length > 0 && (
              <div className="mt-2 text-red-600">{result.errors.join(" | ")}</div>
            )}
          </div>
        )}
      </Card>
    </AdminShell>
  );
}
