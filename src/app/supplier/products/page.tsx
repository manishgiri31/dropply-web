"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Boxes,
  Check,
  Edit3,
  ExternalLink,
  Package,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, SearchInput } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "@/components/ui/toast";
import { EASE_EXPO, SPRING_SNAPPY } from "@/lib/motion";
import { formatCurrency, formatDate } from "@/lib/utils";

interface SupplierVariant {
  id: string;
  variantSku: string;
  packLabel: string;
  supplierPrice: number;
  baseBuyerPrice: number;
  moqPacks: number;
  stockPacks: number;
  isActive: boolean;
}

interface SupplierProduct {
  id: string;
  sku: string;
  name: string;
  slug: string;
  hsnCode: string;
  gstRate: number;
  isActive: boolean;
  images: string[];
  updatedAt: string;
  category: { id: string; name: string; slug: string };
  variants: SupplierVariant[];
}

export default function SupplierProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<SupplierProduct[]>([]);
  const [supplierStatus, setSupplierStatus] = useState("PENDING");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [sortBy, setSortBy] = useState<"newest" | "name_asc" | "stock_asc">("newest");

  // Inline variant editor state
  const [editingVariantId, setEditingVariantId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({
    stockPacks: 0,
    supplierPrice: 0,
    moqPacks: 1,
  });
  const [savingVariant, setSavingVariant] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await fetch("/api/supplier/products", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login?next=/supplier/products");
        return;
      }
      if (!res.ok) {
        setLoadError(true);
        return;
      }
      const d = await res.json();
      setProducts(d.products || []);
      if (d.supplierStatus) setSupplierStatus(d.supplierStatus);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products) {
      if (p.category) map.set(p.category.id, p.category.name);
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [products]);

  const stats = useMemo(() => {
    const total = products.length;
    const active = products.filter((p) => p.isActive).length;
    const inactive = total - active;
    const lowStock = products.reduce(
      (sum, p) => sum + p.variants.filter((v) => v.stockPacks <= 5).length,
      0
    );
    return { total, active, inactive, lowStock };
  }, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (categoryFilter !== "ALL" && p.category?.id !== categoryFilter) return false;
      if (statusFilter === "ACTIVE" && !p.isActive) return false;
      if (statusFilter === "INACTIVE" && p.isActive) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.hsnCode.toLowerCase().includes(q)
      );
    });

    if (sortBy === "name_asc") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortBy === "stock_asc") {
      return [...list].sort((a, b) => {
        const sa = a.variants.reduce((s, v) => s + v.stockPacks, 0);
        const sb = b.variants.reduce((s, v) => s + v.stockPacks, 0);
        return sa - sb;
      });
    }
    return list;
  }, [products, query, categoryFilter, statusFilter, sortBy]);

  function startEditVariant(v: SupplierVariant) {
    setEditingVariantId(v.id);
    setEditDraft({
      stockPacks: v.stockPacks,
      supplierPrice: v.supplierPrice,
      moqPacks: v.moqPacks,
    });
  }

  async function saveVariant(productId: string, variantId: string) {
    if (editDraft.stockPacks < 0 || !Number.isInteger(editDraft.stockPacks)) {
      toast.error("Invalid stock", "Stock packs must be a non-negative integer.");
      return;
    }
    if (editDraft.supplierPrice <= 0) {
      toast.error("Invalid price", "Supplier price must be greater than 0.");
      return;
    }
    if (editDraft.moqPacks < 1) {
      toast.error("Invalid MOQ", "MOQ must be at least 1 box.");
      return;
    }

    setSavingVariant(true);
    try {
      const res = await fetch(
        `/api/supplier/products/${productId}/variants/${variantId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(editDraft),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error("Update failed", data.error || "Check values and try again.");
        return;
      }
      setProducts((prev) =>
        prev.map((p) =>
          p.id !== productId
            ? p
            : {
                ...p,
                variants: p.variants.map((v) =>
                  v.id === variantId ? { ...v, ...data.variant } : v
                ),
              }
        )
      );
      setEditingVariantId(null);
      toast.success("Variant Updated", "Stock, MOQ, and pricing slabs recalculated.");
    } catch {
      toast.error("Network error", "Could not update variant.");
    } finally {
      setSavingVariant(false);
    }
  }

  const isApproved = supplierStatus === "ACTIVE";

  return (
    <SupplierShell activeKey="products">
      <PageHeader
        title="Carton & Box Variant Catalog"
        description="Manage wholesale box packs, MOQs, stock counts, and factory rates."
        actions={
          isApproved ? (
            <Button asChild variant="primary">
              <Link href="/supplier/products/new">
                <Plus size={15} /> Add Product &amp; Variants
              </Link>
            </Button>
          ) : (
            <Button asChild variant="secondary">
              <Link href="/supplier/onboarding">Complete KYC to List SKUs</Link>
            </Button>
          )
        }
      />

      {!loading && !loadError && (
        <div className="mb-6 space-y-4">
          {/* Summary Bar */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Total SKUs", val: stats.total },
              { label: "Active", val: stats.active },
              { label: "Inactive", val: stats.inactive },
              { label: "Low Stock Variants", val: stats.lowStock },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
              >
                <div className="text-11 font-medium text-[var(--muted)]">{s.label}</div>
                <div className="tnum mt-1 text-xl font-semibold text-[var(--ink)]">{s.val}</div>
              </div>
            ))}
          </div>

          {/* Search, Category, Status & Sort */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-[220px] flex-1">
              <SearchInput
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by product name, SKU, or HSN..."
              />
            </div>
            <div className="w-48 shrink-0">
              <Select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="ALL">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="w-40 shrink-0">
              <Select
                aria-label="Sort catalog"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "newest" | "name_asc" | "stock_asc")}
              >
                <option value="newest">Recently Updated</option>
                <option value="name_asc">Name: A to Z</option>
                <option value="stock_asc">Stock: Low to High</option>
              </Select>
            </div>
          </div>

          {/* Status Pills */}
          <div className="flex items-center gap-2">
            {(["ALL", "ACTIVE", "INACTIVE"] as const).map((st) => {
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`relative rounded-pill border px-3.5 py-1.5 text-12 font-semibold transition-colors ${
                    active
                      ? "border-[var(--accent)] text-white"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted-80)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sup-prod-status-pill"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-pill bg-[var(--accent)]"
                    />
                  )}
                  <span className="relative z-10">
                    {st === "ALL" ? "All" : st === "ACTIVE" ? "Active" : "Inactive"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40 rounded-[18px]" />
          ))}
        </div>
      ) : loadError ? (
        <EmptyState
          icon={RotateCcw}
          title="Could not load catalog"
          description="There was a temporary issue loading your supplier products."
          action={
            <Button variant="primary" onClick={loadProducts}>
              Retry
            </Button>
          }
        />
      ) : products.length === 0 ? (
        <EmptyState
          icon={Boxes}
          title="No products listed yet"
          description="Add your first building material carton SKU with automated volume pricing slabs."
          action={
            isApproved ? (
              <Button asChild variant="primary">
                <Link href="/supplier/products/new">Add First Product</Link>
              </Button>
            ) : (
              <Button asChild variant="secondary">
                <Link href="/supplier/onboarding">Complete Onboarding</Link>
              </Button>
            )
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No matching SKUs"
          description="No products match your search or filter criteria."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQuery("");
                setCategoryFilter("ALL");
                setStatusFilter("ALL");
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((p, idx) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.3,
                delay: Math.min(idx * 0.04, 0.25),
                ease: EASE_EXPO,
              }}
            >
              <Card className="bg-[var(--surface)] p-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-soft)] pb-4">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[var(--border-soft)] bg-[var(--surface-alt)] p-1.5">
                      {p.images?.[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.images[0]} alt={p.name} className="h-full w-full object-contain" />
                      ) : (
                        <Package size={20} className="text-[var(--ink-muted)]" />
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-[var(--ink)]">{p.name}</h2>
                        <Badge variant="tone" tone={p.isActive ? "ok" : "neutral"}>
                          {p.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <p className="mt-1 font-mono text-12 text-[var(--muted)]">
                        SKU: {p.sku} · HSN {p.hsnCode} · GST {p.gstRate}%
                        {p.category?.name ? ` · ${p.category.name}` : ""}
                        {p.updatedAt ? ` · Updated ${formatDate(p.updatedAt)}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button asChild size="xs" variant="secondary">
                      <Link href={`/products/${p.slug}`} target="_blank">
                        Storefront <ExternalLink size={11} />
                      </Link>
                    </Button>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {p.variants.map((v) => {
                    const isEditing = editingVariantId === v.id;
                    return (
                      <div
                        key={v.id}
                        className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)] p-3.5 text-12"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-semibold text-[var(--ink)]">{v.packLabel}</div>
                            <div className="mt-0.5 font-mono text-[var(--muted)]">
                              {v.variantSku} · MOQ {v.moqPacks}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Badge
                              variant="tone"
                              tone={v.stockPacks <= 0 ? "danger" : v.stockPacks <= 5 ? "warn" : "ok"}
                            >
                              {v.stockPacks} boxes
                            </Badge>
                            {!isEditing && (
                              <button
                                type="button"
                                aria-label={`Edit ${v.variantSku}`}
                                onClick={() => startEditVariant(v)}
                                className="rounded-full p-1 text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--accent)]"
                              >
                                <Edit3 size={13} />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="mt-2 font-mono text-[var(--ink)]">
                          Your Rate: <strong>{formatCurrency(v.supplierPrice)}</strong> · Buyer Base:{" "}
                          <strong>{formatCurrency(v.baseBuyerPrice)}</strong>
                        </div>

                        <AnimatePresence>
                          {isEditing && (
                            <motion.div
                              initial={{ opacity: 0, y: -4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={SPRING_SNAPPY}
                              className="mt-3 space-y-2 border-t border-[var(--border)] pt-3"
                            >
                              <div className="grid grid-cols-3 gap-2">
                                <div>
                                  <span className="text-10 text-[var(--muted)]">Stock</span>
                                  <Input
                                    type="number"
                                    min="0"
                                    value={editDraft.stockPacks}
                                    onChange={(e) =>
                                      setEditDraft({
                                        ...editDraft,
                                        stockPacks: Number(e.target.value),
                                      })
                                    }
                                    className="h-8 text-12 font-mono"
                                  />
                                </div>
                                <div>
                                  <span className="text-10 text-[var(--muted)]">Rate (₹)</span>
                                  <Input
                                    type="number"
                                    min="1"
                                    value={editDraft.supplierPrice}
                                    onChange={(e) =>
                                      setEditDraft({
                                        ...editDraft,
                                        supplierPrice: Number(e.target.value),
                                      })
                                    }
                                    className="h-8 text-12 font-mono"
                                  />
                                </div>
                                <div>
                                  <span className="text-10 text-[var(--muted)]">MOQ</span>
                                  <Input
                                    type="number"
                                    min="1"
                                    value={editDraft.moqPacks}
                                    onChange={(e) =>
                                      setEditDraft({
                                        ...editDraft,
                                        moqPacks: Number(e.target.value),
                                      })
                                    }
                                    className="h-8 text-12 font-mono"
                                  />
                                </div>
                              </div>
                              <div className="flex justify-end gap-2">
                                <Button
                                  size="xs"
                                  variant="ghost"
                                  disabled={savingVariant}
                                  onClick={() => setEditingVariantId(null)}
                                >
                                  <X size={12} /> Cancel
                                </Button>
                                <Button
                                  size="xs"
                                  variant="primary"
                                  loading={savingVariant}
                                  onClick={() => saveVariant(p.id, v.id)}
                                >
                                  <Check size={12} /> Save
                                </Button>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </SupplierShell>
  );
}
