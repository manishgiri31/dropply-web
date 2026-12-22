"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Scale, Package } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BreadcrumbJsonLd, WebPageJsonLd } from "@/components/seo/json-ld";
import { formatCurrency } from "@/lib/utils";

interface CompareProduct {
  id: string;
  name: string;
  slug: string;
  sku: string;
  brand: string | null;
  hsnCode: string;
  gstRate: number;
  material: string | null;
  finish: string | null;
  warranty?: string;
  category: { name: string };
  variants: Array<{
    packLabel: string;
    unitsPerPack: number;
    moqPacks: number;
    baseBuyerPrice: number;
    weightGrams: number;
    stockPacks: number;
  }>;
}

export default function ComparePage() {
  const [products, setProducts] = useState<CompareProduct[]>([]);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);

  useEffect(() => {
    fetch("/api/products?limit=24")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.products)) {
          setProducts(d.products);
          setSelectedSlugs(d.products.slice(0, 3).map((p: CompareProduct) => p.slug));
        }
      })
      .catch(() => {});
  }, []);

  const compared = products.filter((p) => selectedSlugs.includes(p.slug)).slice(0, 3);

  function toggleProduct(slug: string) {
    setSelectedSlugs((prev) =>
      prev.includes(slug)
        ? prev.filter((s) => s !== slug)
        : prev.length >= 3
          ? [...prev.slice(1), slug]
          : [...prev, slug]
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />
      <WebPageJsonLd
        title="Product Comparisons | Dropply Enterprises"
        description="Compare B2B hardware, plywood, fastener, and sanitaryware SKUs side by side."
        path="/compare"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Compare Products", path: "/compare" },
        ]}
      />

      <main className="mx-auto w-full max-w-page flex-1 px-4 py-10 md:px-6 lg:px-8">
        <div className="flex items-center gap-2 text-12 font-semibold uppercase tracking-wide text-[var(--accent)]">
          <Scale size={14} /> Side-by-Side Spec Matrix
        </div>
        <h1 className="mt-2 text-title-sm font-semibold tracking-tight md:text-title">
          Product Comparisons
        </h1>
        <p className="mt-2 text-body text-[var(--muted)]">
          Select up to 3 SKUs to compare carton pricing, MOQ, GST rate, material, and stock availability.
        </p>

        {products.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {products.map((p) => {
              const active = selectedSlugs.includes(p.slug);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggleProduct(p.slug)}
                  className={`rounded-full border px-3.5 py-1.5 text-12 font-medium transition-colors ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border)] bg-white text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {p.name}
                </button>
              );
            })}
          </div>
        )}

        {compared.length === 0 ? (
          <div className="mt-10 rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)] p-10 text-center">
            <Package size={36} className="mx-auto text-[var(--muted)]" />
            <p className="mt-3 text-14 font-medium text-[var(--ink)]">
              No catalog SKUs available to compare yet.
            </p>
            <Link href="/products" className="mt-3 inline-block text-13 font-semibold text-[var(--accent)] hover:underline">
              Browse Catalog &rarr;
            </Link>
          </div>
        ) : (
          <div className="mt-8 overflow-x-auto rounded-[18px] border border-[var(--border)]">
            <table className="w-full min-w-[640px] border-collapse text-left text-14">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-alt)]">
                  <th className="p-4 font-semibold text-[var(--muted)]">Specification</th>
                  {compared.map((p) => (
                    <th key={p.id} className="p-4 font-semibold text-[var(--ink)]">
                      <Link href={`/products/${p.slug}`} className="hover:text-[var(--accent)] hover:underline">
                        {p.name}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {[
                  { label: "SKU", render: (p: CompareProduct) => p.sku },
                  { label: "Category", render: (p: CompareProduct) => p.category?.name || "—" },
                  { label: "Brand", render: (p: CompareProduct) => p.brand || "Dropply Verified" },
                  {
                    label: "Base Pack Price",
                    render: (p: CompareProduct) =>
                      p.variants[0] ? formatCurrency(p.variants[0].baseBuyerPrice) : "—",
                  },
                  {
                    label: "MOQ / Pack",
                    render: (p: CompareProduct) =>
                      p.variants[0]
                        ? `${p.variants[0].moqPacks} pack (${p.variants[0].unitsPerPack} pcs)`
                        : "—",
                  },
                  { label: "HSN & GST", render: (p: CompareProduct) => `${p.hsnCode} (${p.gstRate}%)` },
                  { label: "Material", render: (p: CompareProduct) => p.material || "Standard" },
                  { label: "Finish", render: (p: CompareProduct) => p.finish || "Factory Finish" },
                  {
                    label: "Live Stock",
                    render: (p: CompareProduct) =>
                      p.variants[0] ? `${p.variants[0].stockPacks} packs` : "—",
                  },
                ].map((row) => (
                  <tr key={row.label}>
                    <td className="p-4 font-medium text-[var(--muted)]">{row.label}</td>
                    {compared.map((p) => (
                      <td key={p.id} className="p-4 text-[var(--ink)]">
                        {row.render(p)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
