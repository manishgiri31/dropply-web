"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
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
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setCategory(searchParams.get("category") ?? "");
    setQuery(searchParams.get("q") ?? "");
    setMaterial(searchParams.get("material") ?? "");
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => (r.ok ? r.json() : { categories: [] }))
      .then((d) => setCategories(d.categories ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      limit: "12",
      page: String(page),
      sort,
    });
    if (category) params.set("category", category);
    if (query.trim()) params.set("q", query.trim());
    if (material.trim()) params.set("material", material.trim());
    if (minPrice.trim()) params.set("minPrice", minPrice.trim());
    if (maxPrice.trim()) params.set("maxPrice", maxPrice.trim());
    if (inStock) params.set("inStock", "true");

    fetch(`/api/products?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : { products: [], pagination: { total: 0, totalPages: 1 } }))
      .then((d) => {
        setProducts(d.products ?? []);
        setTotal(d.pagination?.total ?? 0);
        setTotalPages(Math.max(1, d.pagination?.totalPages ?? 1));
      })
      .catch(() => {
        setProducts([]);
        setTotal(0);
        setTotalPages(1);
      })
      .finally(() => setLoading(false));
  }, [category, query, material, minPrice, maxPrice, inStock, sort, page]);

  function clearAll() {
    setCategory("");
    setQuery("");
    setMaterial("");
    setMinPrice("");
    setMaxPrice("");
    setInStock(false);
    setSort("newest");
    setPage(1);
    router.push("/products");
  }

  const hasActiveFilters = Boolean(
    category || query || material || minPrice || maxPrice || inStock || sort !== "newest"
  );

  return (
    <div className="mx-auto max-w-page px-4 py-10 md:px-6 lg:px-8">
      {/* Header */}
      <div className="border-b border-[var(--border)] pb-8">
        <p className="font-mono text-12 font-semibold uppercase tracking-eyebrow text-[var(--accent)]">
          B2B Wholesale Catalog
        </p>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <h1 className="text-[clamp(28px,4vw,40px)] font-semibold leading-[1.1] tracking-tight text-[var(--ink)]">
            All wholesale products
          </h1>
          <p className="text-14 tnum text-[var(--muted)]">
            {total} {total === 1 ? "SKU" : "SKUs"} available
          </p>
        </div>

        {/* Search + Filter Controls */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <SearchInput
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search SKU, product name, HSN..."
            />
          </div>
          <Input
            value={material}
            onChange={(e) => {
              setMaterial(e.target.value);
              setPage(1);
            }}
            placeholder="Material (SS304, Brass, PVC)"
          />
          <Input
            type="number"
            min="0"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
            }}
            placeholder="Min ₹/box"
          />
          <Input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            placeholder="Max ₹/box"
          />
          <Select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="moq_asc">Lowest MOQ</option>
            <option value="name_asc">Name: A to Z</option>
          </Select>
        </div>

        {/* Category Pills + In Stock */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCategory("");
              setPage(1);
            }}
            className={`rounded-pill border px-4 py-1.5 text-12 font-semibold transition-colors ${
              category === ""
                ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                : "border-[var(--border)] bg-white text-[var(--ink)] hover:border-[var(--ink)]"
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.slug);
                setPage(1);
              }}
              className={`rounded-pill border px-4 py-1.5 text-12 font-semibold transition-colors ${
                category === cat.slug
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--border)] bg-white text-[var(--ink)] hover:border-[var(--accent)]"
              }`}
            >
              {cat.name}
            </button>
          ))}

          <label className="ml-auto inline-flex cursor-pointer items-center gap-2 rounded-pill border border-[var(--border)] bg-[var(--surface-alt)] px-3.5 py-1.5 text-12 font-semibold text-[var(--ink)]">
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => {
                setInStock(e.target.checked);
                setPage(1);
              }}
              className="accent-[var(--accent)]"
            />
            In stock only
          </label>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-12 font-semibold text-[var(--accent)] hover:underline"
            >
              <X size={12} /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <Skeleton key={i} className="h-[380px] w-full rounded-[18px]" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title="No matching wholesale SKUs"
            description="Adjust your search, price, or category filters to see available hardware, plywood fittings, and sanitaryware lots."
            action={
              <Button variant="secondary" size="sm" onClick={clearAll}>
                Clear Filters
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p) => (
              <StoreProductCard key={p.id} product={p} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-12 flex items-center justify-center gap-3 border-t border-[var(--border-soft)] pt-8">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                icon={<ChevronLeft size={14} />}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="px-3 text-14 tnum text-[var(--muted)]">
                Page <strong className="text-[var(--ink)]">{page}</strong> of{" "}
                <strong className="text-[var(--ink)]">{totalPages}</strong>
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= totalPages}
                iconRight={<ChevronRight size={14} />}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function ProductsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />
      <main id="main" className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-page px-4 py-12 text-14 text-[var(--muted)]">
              Loading wholesale catalog...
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
