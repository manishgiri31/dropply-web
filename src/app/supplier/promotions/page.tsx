"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  BarChart3,
  Boxes,
  Info,
  Layers,
  LifeBuoy,
  RotateCcw,
  Tag,
} from "lucide-react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { RevealSection } from "@/components/motion/creative-effects";
import { EASE_EXPO } from "@/lib/motion";
import { formatCurrency } from "@/lib/utils";

interface PricingSlabRow {
  id: string;
  minPacks: number;
  maxPacks: number | null;
  buyerUnitPrice: number;
}

interface VariantRow {
  id: string;
  variantSku: string;
  packLabel: string;
  supplierPrice: number;
  baseBuyerPrice: number;
  moqPacks: number;
  pricingSlabs: PricingSlabRow[];
}

interface ProductRow {
  id: string;
  sku: string;
  name: string;
  isActive: boolean;
  variants: VariantRow[];
}

export default function SupplierPromotionsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await fetch("/api/supplier/products", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login?next=/supplier/promotions");
        return;
      }
      if (!res.ok) {
        setLoadError(true);
        return;
      }
      const d = await res.json();
      setProducts(d.products || []);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  return (
    <SupplierShell activeKey="promotions">
      <PageHeader
        title="Promotions, Offers & Pricing Slabs"
        description="Understand how volume slab tiers are generated from your supplier rate and how platform trade schemes work."
      />

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 rounded-[18px]" />
          <Skeleton className="h-64 rounded-[18px]" />
        </div>
      ) : loadError ? (
        <EmptyState
          icon={RotateCcw}
          title="Could not load pricing slabs"
          description="There was a temporary issue loading your supplier products and pricing slabs."
          action={
            <Button variant="primary" onClick={loadProducts}>
              Retry
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Transparent Pricing & Admin-Scheme Policy */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: EASE_EXPO }}
            className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-6"
          >
            <div className="flex items-start gap-3.5">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                <Info size={18} />
              </div>
              <div className="space-y-2">
                <h2 className="text-base font-semibold text-[var(--ink)]">
                  How Supplier Pricing &amp; Platform Schemes Work
                </h2>
                <p className="text-13 leading-relaxed text-[var(--muted)]">
                  Dropply does not currently expose self-serve supplier coupon codes, time-limited promotional offers, or campaign builders. Instead:
                </p>
                <ul className="list-disc space-y-1 pl-5 text-13 text-[var(--muted)]">
                  <li>
                    <strong className="text-[var(--ink)]">Automated Volume Slabs:</strong> When you set or update <code className="font-mono text-12">supplierPrice</code> on a variant, Dropply generates tiered buyer slab prices (e.g., 1–4, 5–19, 20+ cartons) using your supplier margin configuration.
                  </li>
                  <li>
                    <strong className="text-[var(--ink)]">Platform GST Trade Schemes:</strong> Platform-wide trade schemes (<code className="font-mono text-12">Scheme</code>) are configured and moderated exclusively by Dropply Administrators.
                  </li>
                </ul>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button asChild size="sm" variant="primary">
                    <Link href="/supplier/products">
                      <Boxes size={14} /> Adjust Variant Rates
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="secondary">
                    <Link href="/supplier/inventory">
                      <Layers size={14} /> Inventory &amp; Stock
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="secondary">
                    <Link href="/supplier/analytics">
                      <BarChart3 size={14} /> Analytics
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="ghost">
                    <Link href="/supplier/support">
                      <LifeBuoy size={14} /> Help &amp; Support
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Real Variant Pricing Slabs Overview */}
          <RevealSection>
            <Card className="bg-[var(--surface)] p-5">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <h2 className="flex items-center gap-2 text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                  <Tag size={15} className="text-[var(--accent)]" />
                  Active Volume Pricing Slabs ({products.length} SKUs)
                </h2>
                <Link
                  href="/supplier/products"
                  className="text-12 font-semibold text-[var(--accent)] hover:underline"
                >
                  Edit Rates in Catalog &rsaquo;
                </Link>
              </div>

              {products.length === 0 ? (
                <p className="py-8 text-center text-13 text-[var(--muted)]">
                  No products listed yet. Add a carton SKU to generate volume pricing slabs.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {products.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-14 font-semibold text-[var(--ink)]">{p.name}</span>
                          <span className="ml-2 font-mono text-12 text-[var(--muted)]">{p.sku}</span>
                        </div>
                        <Badge variant="tone" tone={p.isActive ? "ok" : "neutral"}>
                          {p.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>

                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        {p.variants.map((v) => (
                          <div
                            key={v.id}
                            className="rounded-[10px] border border-[var(--border-soft)] bg-[var(--surface)] p-3 text-12"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-[var(--ink)]">{v.packLabel}</span>
                              <span className="font-mono text-[var(--muted)]">MOQ {v.moqPacks}</span>
                            </div>
                            <div className="mt-1 font-mono text-[var(--muted)]">
                              Your Rate: <strong className="text-[var(--ink)]">{formatCurrency(v.supplierPrice)}</strong> ·
                              Base Buyer: <strong className="text-[var(--ink)]">{formatCurrency(v.baseBuyerPrice)}</strong>
                            </div>
                            {v.pricingSlabs.length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {v.pricingSlabs.map((slab) => (
                                  <span
                                    key={slab.id}
                                    className="rounded-xs border border-[var(--border)] bg-[var(--surface-alt)] px-2 py-0.5 font-mono text-11 text-[var(--ink)]"
                                  >
                                    {slab.minPacks}
                                    {slab.maxPacks ? `–${slab.maxPacks}` : "+"}: {formatCurrency(slab.buyerUnitPrice)}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </RevealSection>
        </div>
      )}
    </SupplierShell>
  );
}
