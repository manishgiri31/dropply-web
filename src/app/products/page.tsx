"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import {
  StoreProductCard,
  type StorefrontProductCardData,
} from "@/components/store/product-card";
import { Button } from "@/components/ui/button";
import { Input, SearchInput } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { BreadcrumbJsonLd, WebPageJsonLd } from "@/components/seo/json-ld";
import { EASE_EXPO, SPRING_SNAPPY, SPRING_SMOOTH } from "@/lib/motion";

interface Category {
  id: string;
  name: string;
  slug: string;
  hsnDefault: string | null;
}

function ProductsExplorer() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<StorefrontProductCardData[]>([]);
  const [category, setCategory] = useState(searchParams.get("category") ?? "");
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [material, setMaterial] = useState(searchParams.get("material") ?? "");
  const [brand, setBrand] = useState(searchParams.get("brand") ?? "");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") ?? "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") ?? "");
  const [maxMoq, setMaxMoq] = useState(searchParams.get("maxMoq") ?? "");
  const [inStock, setInStock] = useState(searchParams.get("inStock") === "true");
  const [sort, setSort] = useState(searchParams.get("sort") ?? "newest");
  const [page, setPage] = useState(Math.max(1, Number(searchParams.get("page") || "1")));
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setCategory(searchParams.get("category") ?? "");
    setQuery(searchParams.get("q") ?? "");
    setMaterial(searchParams.get("material") ?? "");
    setBrand(searchParams.get("brand") ?? "");
    setMinPrice(searchParams.get("minPrice") ?? "");
    setMaxPrice(searchParams.get("maxPrice") ?? "");
    setMaxMoq(searchParams.get("maxMoq") ?? "");
    setInStock(searchParams.get("inStock") === "true");
    setSort(searchParams.get("sort") ?? "newest");
    setPage(Math.max(1, Number(searchParams.get("page") || "1")));
  }, [searchParams]);

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => (r.ok ? r.json() : { categories: [] }))
      .then((d) => setCategories(d.categories ?? []))
      .catch(() => {});
  }, []);

  const syncUrl = useCallback(
    (overrides?: Partial<Record<string, string | boolean | number>>) => {
      const nextState = {
        category,
        q: query.trim(),
        material: material.trim(),
        brand: brand.trim(),
        minPrice: minPrice.trim(),
        maxPrice: maxPrice.trim(),
        maxMoq: maxMoq.trim(),
        inStock,
        sort,
        page,
        ...overrides,
      };
      const params = new URLSearchParams();
      if (nextState.category) params.set("category", String(nextState.category));
      if (nextState.q) params.set("q", String(nextState.q));
      if (nextState.material) params.set("material", String(nextState.material));
      if (nextState.brand) params.set("brand", String(nextState.brand));
      if (nextState.minPrice) params.set("minPrice", String(nextState.minPrice));
      if (nextState.maxPrice) params.set("maxPrice", String(nextState.maxPrice));
      if (nextState.maxMoq) params.set("maxMoq", String(nextState.maxMoq));
      if (nextState.inStock) params.set("inStock", "true");
      if (nextState.sort && nextState.sort !== "newest") params.set("sort", String(nextState.sort));
      if (Number(nextState.page) > 1) params.set("page", String(nextState.page));
      const qs = params.toString();
      router.replace(qs ? `/products?${qs}` : "/products", { scroll: false });
    },
    [category, query, material, brand, minPrice, maxPrice, maxMoq, inStock, sort, page, router]
  );

  const loadProducts = useCallback(() => {
    setLoading(true);
    setFetchError(false);
    const params = new URLSearchParams({
      limit: "12",
      page: String(page),
      sort,
    });
    if (category) params.set("category", category);
    if (query.trim()) params.set("q", query.trim());
    if (material.trim()) params.set("material", material.trim());
    if (brand.trim()) params.set("brand", brand.trim());
    if (minPrice.trim()) params.set("minPrice", minPrice.trim());
    if (maxPrice.trim()) params.set("maxPrice", maxPrice.trim());
    if (maxMoq.trim()) params.set("maxMoq", maxMoq.trim());
    if (inStock) params.set("inStock", "true");

    fetch(`/api/products?${params.toString()}`)
      .then((r) => {
        if (!r.ok) throw new Error("Fetch failed");
        return r.json();
      })
      .then((d) => {
        setProducts(d.products ?? []);
        setTotal(d.pagination?.total ?? 0);
        setTotalPages(Math.max(1, d.pagination?.totalPages ?? 1));
      })
      .catch(() => {
        setFetchError(true);
        setProducts([]);
        setTotal(0);
        setTotalPages(1);
      })
      .finally(() => setLoading(false));
  }, [category, query, material, brand, minPrice, maxPrice, maxMoq, inStock, sort, page]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  function clearAll() {
    setCategory("");
    setQuery("");
    setMaterial("");
    setBrand("");
    setMinPrice("");
    setMaxPrice("");
    setMaxMoq("");
    setInStock(false);
    setSort("newest");
    setPage(1);
    router.push("/products");
  }

  const activeChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];
    if (category) {
      const catName = categories.find((c) => c.slug === category)?.name ?? category;
      chips.push({
        key: "category",
        label: `Category: ${catName}`,
        onRemove: () => {
          setCategory("");
          setPage(1);
          syncUrl({ category: "", page: 1 });
        },
      });
    }
    if (query.trim()) {
      chips.push({
        key: "q",
        label: `Search: "${query.trim()}"`,
        onRemove: () => {
          setQuery("");
          setPage(1);
          syncUrl({ q: "", page: 1 });
        },
      });
    }
    if (brand.trim()) {
      chips.push({
        key: "brand",
        label: `Brand: ${brand.trim()}`,
        onRemove: () => {
          setBrand("");
          setPage(1);
          syncUrl({ brand: "", page: 1 });
        },
      });
    }
    if (material.trim()) {
      chips.push({
        key: "material",
        label: `Material: ${material.trim()}`,
        onRemove: () => {
          setMaterial("");
          setPage(1);
          syncUrl({ material: "", page: 1 });
        },
      });
    }
    if (minPrice || maxPrice) {
      chips.push({
        key: "price",
        label: `Price: ₹${minPrice || "0"} – ₹${maxPrice || "∞"}`,
        onRemove: () => {
          setMinPrice("");
          setMaxPrice("");
          setPage(1);
          syncUrl({ minPrice: "", maxPrice: "", page: 1 });
        },
      });
    }
    if (maxMoq) {
      chips.push({
        key: "moq",
        label: `Max MOQ: ${maxMoq} boxes`,
        onRemove: () => {
          setMaxMoq("");
          setPage(1);
          syncUrl({ maxMoq: "", page: 1 });
        },
      });
    }
    if (inStock) {
      chips.push({
        key: "inStock",
        label: "In Stock Only",
        onRemove: () => {
          setInStock(false);
          setPage(1);
          syncUrl({ inStock: false, page: 1 });
        },
      });
    }
    return chips;
  }, [category, categories, query, brand, material, minPrice, maxPrice, maxMoq, inStock, syncUrl]);

  const FilterControls = () => (
    <div className="space-y-5">
      <div>
        <label htmlFor="filter-brand" className="mb-1.5 block text-12 font-semibold text-[var(--ink-muted-80)]">
          Brand
        </label>
        <Input
          id="filter-brand"
          value={brand}
          onChange={(e) => {
            setBrand(e.target.value);
            setPage(1);
            syncUrl({ brand: e.target.value, page: 1 });
          }}
          placeholder="e.g. Dropply, Apex"
        />
      </div>

      <div>
        <label htmlFor="filter-material" className="mb-1.5 block text-12 font-semibold text-[var(--ink-muted-80)]">
          Material
        </label>
        <Input
          id="filter-material"
          value={material}
          onChange={(e) => {
            setMaterial(e.target.value);
            setPage(1);
            syncUrl({ material: e.target.value, page: 1 });
          }}
          placeholder="SS304, Brass, PVC, BWP"
        />
      </div>

      <div>
        <span className="mb-1.5 block text-12 font-semibold text-[var(--ink-muted-80)]">
          Box Price Range (₹)
        </span>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            min="0"
            aria-label="Minimum price per box"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
              syncUrl({ minPrice: e.target.value, page: 1 });
            }}
            placeholder="Min ₹"
          />
          <Input
            type="number"
            min="0"
            aria-label="Maximum price per box"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
              syncUrl({ maxPrice: e.target.value, page: 1 });
            }}
            placeholder="Max ₹"
          />
        </div>
      </div>

      <div>
        <label htmlFor="filter-moq" className="mb-1.5 block text-12 font-semibold text-[var(--ink-muted-80)]">
          Max MOQ (Boxes)
        </label>
        <Input
          id="filter-moq"
          type="number"
          min="1"
          value={maxMoq}
          onChange={(e) => {
            setMaxMoq(e.target.value);
            setPage(1);
            syncUrl({ maxMoq: e.target.value, page: 1 });
          }}
          placeholder="e.g. 5"
        />
      </div>

      <label className="flex cursor-pointer items-center justify-between rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)] px-3.5 py-2.5 text-13 font-medium text-[var(--ink)]">
        <span>In Stock Only</span>
        <input
          type="checkbox"
          checked={inStock}
          onChange={(e) => {
            setInStock(e.target.checked);
            setPage(1);
            syncUrl({ inStock: e.target.checked, page: 1 });
          }}
          className="h-4 w-4 accent-[var(--accent)]"
        />
      </label>

      {activeChips.length > 0 && (
        <Button type="button" variant="ghost" size="sm" block onClick={clearAll}>
          <RotateCcw size={13} /> Clear all filters
        </Button>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-page px-4 py-8 md:px-6 md:py-10 lg:px-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-12 text-[var(--muted)]">
        <Link href="/" className="hover:text-[var(--accent)]">Home</Link>
        <span>/</span>
        <span className="font-medium text-[var(--ink)]">All Products</span>
      </nav>

      {/* Editorial Header */}
      <div className="border-b border-[var(--border)] pb-6">
        <p className="font-mono text-12 font-semibold uppercase tracking-eyebrow text-[var(--accent)]">
          B2B Wholesale Catalog
        </p>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[clamp(28px,4vw,40px)] font-semibold leading-[1.1] tracking-tight text-[var(--ink)]">
              All wholesale products
            </h1>
            <p className="mt-1.5 text-14 text-[var(--muted)]">
              Factory-direct cartons with live MOQ, slab tiers, and HSN GST invoicing.
            </p>
          </div>
          <p className="text-14 font-semibold tnum text-[var(--ink)]">
            {loading ? "Updating..." : `${total} ${total === 1 ? "SKU" : "SKUs"}`}
          </p>
        </div>

        {/* Category Chips */}
        <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { slug: "", name: "All Verticals" },
            ...categories.map((c) => ({ slug: c.slug, name: c.name })),
          ].map((c) => {
            const active = category === c.slug;
            return (
              <button
                key={c.slug || "all"}
                type="button"
                onClick={() => {
                  setCategory(c.slug);
                  setPage(1);
                  syncUrl({ category: c.slug, page: 1 });
                }}
                className={`relative shrink-0 rounded-pill border px-4 py-1.5 text-12 font-semibold transition-colors ${
                  active
                    ? "border-[var(--accent)] text-white"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted-80)] hover:border-[var(--border-strong)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="products-cat-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-pill bg-[var(--accent)]"
                  />
                )}
                <span className="relative z-10">{c.name}</span>
              </button>
            );
          })}
        </div>

        {/* Search + Sort + Mobile Filter Trigger */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <SearchInput
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
                syncUrl({ q: e.target.value, page: 1 });
              }}
              placeholder="Search SKU, product name, brand, or HSN..."
            />
          </div>

          <div className="w-48 shrink-0">
            <Select
              aria-label="Sort products"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
                syncUrl({ sort: e.target.value, page: 1 });
              }}
            >
              <option value="newest">Newest Arrivals</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </Select>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden"
          >
            <SlidersHorizontal size={15} />
            Filters{activeChips.length > 0 ? ` (${activeChips.length})` : ""}
          </Button>
        </div>

        {/* Animated Active Filter Chips */}
        <AnimatePresence>
          {activeChips.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="mt-4 flex flex-wrap items-center gap-2"
            >
              {activeChips.map((chip) => (
                <motion.button
                  key={chip.key}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-soft-border)] bg-[var(--accent-soft)] px-3 py-1 text-12 font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
                >
                  <span>{chip.label}</span>
                  <X size={12} />
                </motion.button>
              ))}
              <button
                type="button"
                onClick={clearAll}
                className="text-12 font-semibold text-[var(--muted)] hover:text-[var(--ink)] hover:underline"
              >
                Clear all
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Main Content: Desktop Sidebar + Product Grid */}
      <div className="mt-8 flex gap-8">
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-20 rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-14 font-semibold text-[var(--ink)]">Filters</h2>
              <SlidersHorizontal size={15} className="text-[var(--muted)]" />
            </div>
            <FilterControls />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-[360px] rounded-[18px]" />
              ))}
            </div>
          ) : fetchError ? (
            <EmptyState
              title="Could not load products"
              description="There was a temporary issue fetching the wholesale catalog."
              action={
                <Button variant="primary" onClick={loadProducts}>
                  Retry
                </Button>
              }
            />
          ) : products.length === 0 ? (
            <EmptyState
              title="No matching wholesale SKUs"
              description="Try clearing a filter or searching by HSN code, material, or product name."
              action={
                <Button variant="primary" onClick={clearAll}>
                  Clear all filters
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {products.map((product, idx) => (
                <motion.div
                  key={product.id}
                  layout
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.38,
                    delay: Math.min(idx * 0.035, 0.25),
                    ease: EASE_EXPO,
                  }}
                >
                  <StoreProductCard product={product} />
                </motion.div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => {
                  const nextPage = Math.max(1, page - 1);
                  setPage(nextPage);
                  syncUrl({ page: nextPage });
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                <ChevronLeft size={16} /> Previous
              </Button>
              <span className="px-3 text-14 tnum text-[var(--muted)]">
                Page {page} of {totalPages}
              </span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => {
                  const nextPage = Math.min(totalPages, page + 1);
                  setPage(nextPage);
                  syncUrl({ page: nextPage });
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                Next <ChevronRight size={16} />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      <AnimatePresence>
        {mobileFiltersOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10002] flex lg:hidden"
          >
            <div
              onClick={() => setMobileFiltersOpen(false)}
              className="fixed inset-0 bg-black/45"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={SPRING_SMOOTH}
              role="dialog"
              aria-modal="true"
              aria-label="Filter products"
              className="relative z-10 flex h-full w-full max-w-[320px] flex-col border-r border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
                <h2 className="text-base font-semibold text-[var(--ink)]">Filter Catalog</h2>
                <button
                  type="button"
                  aria-label="Close filters"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="grid h-8 w-8 place-items-center rounded-full text-[var(--muted)] hover:bg-[var(--surface-alt)]"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto pr-1">
                <FilterControls />
              </div>
              <div className="mt-4 border-t border-[var(--border)] pt-3">
                <Button
                  type="button"
                  variant="primary"
                  block
                  onClick={() => setMobileFiltersOpen(false)}
                >
                  Show {total} Results
                </Button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface)] text-[var(--ink)]">
      <WebPageJsonLd
        title="Wholesale Product Catalog | Dropply Enterprises"
        description="Browse factory-direct architectural hardware, fasteners, plywood, and sanitaryware cartons."
        path="/products"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "All Products", path: "/products" },
        ]}
      />
      <Navbar />
      <main id="main" className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-page px-4 py-12 md:px-6 lg:px-8">
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-[360px] rounded-[18px]" />
                ))}
              </div>
            </div>
          }
        >
          <ProductsExplorer />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
