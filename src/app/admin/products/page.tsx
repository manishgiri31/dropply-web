"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";

interface AdminProduct {
  id: string;
  sku: string;
  name: string;
  hsnCode: string;
  gstRate: number;
  category: { name: string };
  supplier: { firmName: string; supplierCode: string };
  variants: { id: string; packLabel: string; baseBuyerPrice: number; stockPacks: number }[];
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProduct[]>([]);

  useEffect(() => {
    fetch("/api/admin/products")
      .then((r) => (r.ok ? r.json() : { products: [] }))
      .then((d) => setProducts(d.products || []));
  }, []);

  return (
    <AdminShell activeKey="products">
      <PageHeader
        title="Master Catalog SKUs"
        description="Inspect all multi-supplier hardware, plywood, fastener, and sanitaryware cartons."
        actions={
          <Link href="/admin/products/import">
            <Button>Bulk Excel / CSV Import</Button>
          </Link>
        }
      />
      <Card className="p-5">
        <div className="divide-y divide-neutral-100 text-sm">
          {products.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <div className="font-semibold text-neutral-900">{p.name}</div>
                <div className="font-mono text-xs text-neutral-500">
                  {p.sku} · HSN {p.hsnCode} ({p.gstRate}%) · {p.category.name} · Supplier:{" "}
                  {p.supplier.firmName}
                </div>
              </div>
              <div className="text-right font-mono text-xs text-neutral-700">
                {p.variants[0]
                  ? `From ${formatCurrency(p.variants[0].baseBuyerPrice)} · ${p.variants.length} variant(s)`
                  : "No variants"}
              </div>
            </div>
          ))}
          {products.length === 0 && (
            <p className="py-8 text-center text-sm text-neutral-500">
              No products in catalog yet.
            </p>
          )}
        </div>
      </Card>
    </AdminShell>
  );
}
