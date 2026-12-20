"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";

interface SupplierProduct {
  id: string;
  sku: string;
  name: string;
  hsnCode: string;
  gstRate: number;
  variants: {
    id: string;
    variantSku: string;
    packLabel: string;
    supplierPrice: number;
    baseBuyerPrice: number;
    stockPacks: number;
  }[];
}

export default function SupplierProductsPage() {
  const [products, setProducts] = useState<SupplierProduct[]>([]);

  useEffect(() => {
    fetch("/api/supplier/products")
      .then((r) => (r.ok ? r.json() : { products: [] }))
      .then((d) => setProducts(d.products || []));
  }, []);

  return (
    <SupplierShell activeKey="products">
      <PageHeader
        title="Carton & Box Variant Catalog"
        description="Manage wholesale box packs, MOQs, stock counts, and factory rates."
        actions={
          <Link href="/supplier/products/new">
            <Button>+ Add Product &amp; Variants</Button>
          </Link>
        }
      />
      <div className="space-y-4">
        {products.map((p) => (
          <Card key={p.id} className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
              <div>
                <h2 className="font-semibold text-neutral-900">{p.name}</h2>
                <p className="font-mono text-xs text-neutral-500">
                  SKU: {p.sku} · HSN {p.hsnCode} · GST {p.gstRate}%
                </p>
              </div>
              <span className="text-xs font-mono text-neutral-600">
                {p.variants.length} box variant(s)
              </span>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {p.variants.map((v) => (
                <div key={v.id} className="rounded border border-neutral-200 p-3 text-xs">
                  <div className="font-semibold text-neutral-900">{v.packLabel}</div>
                  <div className="mt-1 font-mono text-neutral-500">
                    {v.variantSku} · Stock: {v.stockPacks} boxes
                  </div>
                  <div className="mt-1 font-mono text-neutral-800">
                    Your Rate: {formatCurrency(v.supplierPrice)} · Buyer Base:{" "}
                    {formatCurrency(v.baseBuyerPrice)}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ))}
        {products.length === 0 && (
          <Card className="p-10 text-center text-sm text-neutral-500">
            No products listed yet. Add your first building material SKU.
          </Card>
        )}
      </div>
    </SupplierShell>
  );
}
