"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  AlertTriangle,
  Boxes,
  Check,
  Edit3,
  Layers,
  Package,
  RotateCcw,
  Truck,
  X,
} from "lucide-react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, SearchInput } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "@/components/ui/toast";
import { EASE_EXPO, SPRING_SNAPPY } from "@/lib/motion";

const LOW_STOCK_THRESHOLD = 5;

interface VariantRow {
  id: string;
  variantSku: string;
  packLabel: string;
  moqPacks: number;
  stockPacks: number;
  isActive: boolean;
}

interface ProductRow {
  id: string;
  sku: string;
  name: string;
  isActive: boolean;
  category?: { name: string };
  variants: VariantRow[];
}

interface FlattenedVariant extends VariantRow {
  productId: string;
  productName: string;
  productSku: string;
  productActive: boolean;
  categoryName: string;
}

type StockFilter = "ALL" | "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

export default function SupplierInventoryPage() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [query, setQuery] = useState("");
  const [stockFilter, setStockFilter] = useState<StockFilter>("ALL");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftStock, setDraftStock] = useState<number>(0);
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await fetch("/api/supplier/products", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login?next=/supplier/inventory");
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
    loadInventory();
  }, [loadInventory]);

  const variants = useMemo<FlattenedVariant[]>(() => {
    const list: FlattenedVariant[] = [];
    for (const p of products) {
      for (const v of p.variants || []) {
        list.push({
          ...v,
          productId: p.id,
          productName: p.name,
          productSku: p.sku,
          productActive: p.isActive,
          categoryName: p.category?.name || "Uncategorized",
        });
      }
    }
    return list;
  }, [products]);

  const stats = useMemo(() => {
    const activeProducts = products.filter((p) => p.isActive).length;
    const activeVariants = variants.filter((v) => v.isActive && v.productActive).length;
    const totalPacks = variants.reduce((s, v) => s + v.stockPacks, 0);
    const lowStock = variants.filter(
      (v) => v.stockPacks > 0 && v.stockPacks <= LOW_STOCK_THRESHOLD
    ).length;
    const outOfStock = variants.filter((v) => v.stockPacks <= 0).length;
    return { activeProducts, activeVariants, totalPacks, lowStock, outOfStock };
  }, [products, variants]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return variants.filter((v) => {
      if (stockFilter === "IN_STOCK" && v.stockPacks <= LOW_STOCK_THRESHOLD) return false;
      if (
        stockFilter === "LOW_STOCK" &&
        (v.stockPacks <= 0 || v.stockPacks > LOW_STOCK_THRESHOLD)
      ) {
        return false;
      }
      if (stockFilter === "OUT_OF_STOCK" && v.stockPacks > 0) return false;
      if (!q) return true;
      return (
        v.productName.toLowerCase().includes(q) ||
        v.productSku.toLowerCase().includes(q) ||
        v.variantSku.toLowerCase().includes(q) ||
        v.packLabel.toLowerCase().includes(q)
      );
    });
  }, [variants, query, stockFilter]);

  async function saveStock(v: FlattenedVariant) {
    if (!Number.isInteger(draftStock) || draftStock < 0) {
      toast.error("Invalid stock", "Stock packs must be a non-negative integer.");
      return;
    }
    if (savingId) return;

    setSavingId(v.id);
    try {
      const res = await fetch(
        `/api/supplier/products/${v.productId}/variants/${v.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ stockPacks: draftStock }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error("Stock update failed", data.error || "Could not update stock.");
        return;
      }
      setEditingId(null);
      toast.success("Stock Updated", `${v.variantSku} set to ${data.variant?.stockPacks ?? draftStock} packs.`);
      await loadInventory();
    } catch {
      toast.error("Network error", "Could not update stock.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <SupplierShell activeKey="inventory">
      <PageHeader
        title="Inventory & Stock Control"
        description={`Monitor carton stock across your variants (display low-stock threshold: ≤ ${LOW_STOCK_THRESHOLD} packs).`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="secondary">
              <Link href="/supplier/products">
                <Boxes size={14} /> Carton Catalog
              </Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link href="/supplier/orders">
                <Truck size={14} /> Dispatch Queue
              </Link>
            </Button>
          </div>
        }
      />

      {loading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-28 rounded-[18px]" />
            ))}
          </div>
          <Skeleton className="h-64 rounded-[18px]" />
        </div>
      ) : loadError ? (
        <EmptyState
          icon={RotateCcw}
          title="Could not load inventory"
          description="There was a temporary issue loading your product variants and stock."
          action={
            <Button variant="primary" onClick={loadInventory}>
              Retry
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          <StatGrid>
            <StatCard
              label={`Active Products (${stats.activeVariants} variants)`}
              value={stats.activeProducts}
              icon={Boxes}
            />
            <StatCard
              label="Total Stock Packs"
              value={stats.totalPacks}
              icon={Layers}
            />
            <StatCard
              label={`Low Stock (1–${LOW_STOCK_THRESHOLD})`}
              value={stats.lowStock}
              icon={AlertTriangle}
            />
            <StatCard
              label="Out of Stock (0)"
              value={stats.outOfStock}
              icon={Package}
            />
          </StatGrid>

          {/* Search & Stock Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {(
                [
                  { key: "ALL", label: `All (${variants.length})` },
                  { key: "IN_STOCK", label: "Healthy Stock" },
                  { key: "LOW_STOCK", label: `Low Stock (${stats.lowStock})` },
                  { key: "OUT_OF_STOCK", label: `Out of Stock (${stats.outOfStock})` },
                ] as const
              ).map((f) => {
                const active = stockFilter === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setStockFilter(f.key)}
                    className={`relative shrink-0 rounded-pill border px-3.5 py-1.5 text-12 font-semibold transition-colors ${
                      active
                        ? "border-[var(--accent)] text-white"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted-80)]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="sup-inv-filter"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-pill bg-[var(--accent)]"
                      />
                    )}
                    <span className="relative z-10">{f.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="w-full sm:w-72">
              <SearchInput
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search product, SKU, or variant..."
              />
            </div>
          </div>

          {variants.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="No variants in inventory"
              description="Add your first building material SKU to start tracking carton stock."
              action={
                <Button asChild variant="primary">
                  <Link href="/supplier/products/new">Add Product &amp; Variants</Link>
                </Button>
              }
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No matching variants"
              description="Try clearing your search or stock status filter."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setQuery("");
                    setStockFilter("ALL");
                  }}
                >
                  Reset Filters
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {filtered.map((v, idx) => {
                const isEditing = editingId === v.id;
                const isSaving = savingId === v.id;
                const tone =
                  v.stockPacks <= 0
                    ? "danger"
                    : v.stockPacks <= LOW_STOCK_THRESHOLD
                      ? "warn"
                      : "ok";
                const statusText =
                  v.stockPacks <= 0
                    ? "Out of Stock"
                    : v.stockPacks <= LOW_STOCK_THRESHOLD
                      ? "Low Stock"
                      : "In Stock";

                return (
                  <motion.div
                    key={v.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.25,
                      delay: Math.min(idx * 0.03, 0.2),
                      ease: EASE_EXPO,
                    }}
                  >
                    <Card className="bg-[var(--surface)] p-4">
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-14 font-semibold text-[var(--ink)]">
                              {v.productName}
                            </span>
                            <Badge variant="tone" tone={tone}>
                              {statusText}
                            </Badge>
                            {(!v.isActive || !v.productActive) && (
                              <Badge variant="neutral">Inactive</Badge>
                            )}
                          </div>
                          <p className="mt-1 font-mono text-12 text-[var(--muted)]">
                            {v.variantSku} · {v.packLabel} · MOQ {v.moqPacks} · {v.categoryName}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          {isEditing ? (
                            <div className="flex items-center gap-2">
                              <Input
                                type="number"
                                min="0"
                                aria-label={`New stock packs for ${v.variantSku}`}
                                value={draftStock}
                                onChange={(e) => setDraftStock(Number(e.target.value))}
                                className="h-9 w-24 font-mono text-13"
                              />
                              <Button
                                size="xs"
                                variant="primary"
                                loading={isSaving}
                                onClick={() => saveStock(v)}
                              >
                                <Check size={12} /> Save
                              </Button>
                              <Button
                                size="xs"
                                variant="ghost"
                                disabled={isSaving}
                                onClick={() => setEditingId(null)}
                              >
                                <X size={12} />
                              </Button>
                            </div>
                          ) : (
                            <>
                              <div className="text-right">
                                <div className="tnum font-mono text-base font-semibold text-[var(--ink)]">
                                  {v.stockPacks} packs
                                </div>
                              </div>
                              <Button
                                size="xs"
                                variant="secondary"
                                onClick={() => {
                                  setEditingId(v.id);
                                  setDraftStock(v.stockPacks);
                                }}
                              >
                                <Edit3 size={12} /> Update Stock
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </SupplierShell>
  );
}
