"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Heart, Package, ShoppingBag, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { cn, formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCartDrawer } from "@/components/cart/cart-context";
import { toast } from "@/components/ui/toast";
import { SPRING_SNAPPY, SPRING_SMOOTH } from "@/lib/motion";
import { ProductDescriptionStack } from "@/components/store/product-description-stack";

export interface StorefrontProductCardData {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string | null;
  description?: string | null;
  hsnCode: string;
  gstRate: number;
  material: string | null;
  finish: string | null;
  images: string[];
  category: { name: string; slug: string };
  supplier: { firmName: string; supplierCode: string };
  variants: Array<{
    id: string;
    variantSku: string;
    packLabel: string;
    sizeSpec: string | null;
    moqPacks: number;
    baseBuyerPrice: number;
    stockPacks: number;
    pricingSlabs: Array<{
      id: string;
      minPacks: number;
      maxPacks: number | null;
      buyerUnitPrice: number;
    }>;
  }>;
}

export function StoreProductCard({
  product,
  dark = false,
}: {
  product: StorefrontProductCardData;
  dark?: boolean;
}) {
  const router = useRouter();
  const { openCart, refreshCart } = useCartDrawer();
  const [wishlisted, setWishlisted] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [adding, setAdding] = useState(false);

  const firstVariant = product.variants[0];
  const lowestSlab =
    firstVariant?.pricingSlabs?.[firstVariant.pricingSlabs.length - 1]
      ?.buyerUnitPrice ??
    firstVariant?.baseBuyerPrice ??
    0;
  const hasBulkDiscount =
    firstVariant && lowestSlab < firstVariant.baseBuyerPrice;

  async function handleQuickAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!firstVariant) return;
    setAdding(true);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId: firstVariant.id,
          packsQty: firstVariant.moqPacks,
        }),
      });
      if (res.status === 401) {
        toast.info("Sign in required", "Please sign in as a B2B Buyer to add boxes.");
        router.push(`/login?next=/products/${product.slug}`);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        toast.error("Could not add", data.error || "Check MOQ and stock.");
        return;
      }
      await refreshCart();
      openCart();
      toast.success("Added to Cart", `${firstVariant.moqPacks} box(es) · ${product.name}`);
    } catch {
      toast.error("Network error", "Could not add item to cart.");
    } finally {
      setAdding(false);
    }
  }

  return (
    <>
      <div
        className={cn(
          "group relative flex h-full flex-col rounded-[18px] border p-5 transition-all duration-200 hover:-translate-y-1",
          dark
            ? "border-[#3a3a3d] bg-[var(--surface-tile-1)] text-white hover:border-[#515154]"
            : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)]/60"
        )}
      >
        {/* Square Product Image Plate */}
        <div
          className={cn(
            "relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-sm p-6",
            dark ? "bg-white" : "bg-[var(--surface-alt)]"
          )}
        >
          <Link href={`/products/${product.slug}`} className="flex h-full w-full items-center justify-center">
            {product.images?.[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.images[0]}
                alt={product.name}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-contain transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-[1.05]"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-center">
                <Package size={36} strokeWidth={1.25} className="text-[var(--ink-muted)]" />
                <span className="mt-2 font-mono text-10 uppercase tracking-wide text-[var(--ink-muted)]">
                  {product.sku}
                </span>
              </div>
            )}
          </Link>

          <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1">
            <Badge variant="neutral" shape="rect" className="font-mono">
              HSN {product.hsnCode}
            </Badge>
          </div>

          {/* Wishlist & Quick-View Actions */}
          <div className="absolute right-2.5 top-2.5 flex flex-col gap-1.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.85 }}
              transition={SPRING_SNAPPY}
              aria-label={wishlisted ? "Remove from saved" : "Save SKU"}
              onClick={() => setWishlisted((w) => !w)}
              className="grid h-8 w-8 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)]/95 text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
            >
              <Heart
                size={14}
                className={wishlisted ? "fill-rose-500 text-rose-500" : ""}
              />
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.85 }}
              transition={SPRING_SNAPPY}
              aria-label={`Quick view ${product.name}`}
              onClick={() => setQuickViewOpen(true)}
              className="grid h-8 w-8 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)]/95 text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <Eye size={14} />
            </motion.button>
          </div>
        </div>

        {/* Details */}
        <Link href={`/products/${product.slug}`} className="mt-4 flex flex-1 flex-col">
          <div className="flex items-center justify-between gap-2">
            <span
              className={cn(
                "truncate text-12",
                dark ? "text-[var(--ink-on-dark-muted)]" : "text-[var(--muted)]"
              )}
            >
              {product.category.name}
            </span>
            {firstVariant && (
              <Badge
                variant={dark ? "dark" : "accent"}
                shape="pill"
                className="shrink-0 tnum text-10 px-2 py-0.5"
              >
                MOQ {firstVariant.moqPacks} {firstVariant.packLabel === "1 Pc" ? "pcs" : ""}
              </Badge>
            )}
          </div>

          <h3
            className={cn(
              "mt-1.5 line-clamp-2 text-17 font-semibold leading-[1.24] tracking-body-tight transition-colors",
              dark
                ? "text-white group-hover:text-[var(--accent-on-dark)]"
                : "text-[var(--ink)] group-hover:text-[var(--accent)]"
            )}
          >
            {product.name}
          </h3>

          <p
            className={cn(
              "mt-1 truncate text-12",
              dark ? "text-[var(--ink-on-dark-muted)]" : "text-[var(--muted)]"
            )}
          >
            {[product.brand, product.material, product.finish]
              .filter(Boolean)
              .join(" · ") || `${product.gstRate}% GST`}
          </p>

          {/* Price & Slab Cue */}
          <div
            className={cn(
              "mt-auto border-t pt-3.5 mt-4",
              dark ? "border-[#3a3a3d]" : "border-[var(--border-soft)]"
            )}
          >
            {firstVariant ? (
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <p
                    className={cn(
                      "text-17 font-semibold tnum",
                      dark ? "text-white" : "text-[var(--ink)]"
                    )}
                  >
                    {formatCurrency(firstVariant.baseBuyerPrice)}
                    <span
                      className={cn(
                        "ml-1 text-12 font-normal",
                        dark ? "text-[var(--ink-on-dark-muted)]" : "text-[var(--muted)]"
                      )}
                    >
                      / {firstVariant.packLabel === "1 Pc" ? "pc" : "box"}
                    </span>
                  </p>
                  {hasBulkDiscount ? (
                    <p className="mt-0.5 text-12 font-semibold tnum text-[var(--sig-ok-fg)]">
                      Slab from {formatCurrency(lowestSlab)}/{firstVariant.packLabel === "1 Pc" ? "pc" : "box"}
                    </p>
                  ) : (
                    <p
                      className={cn(
                        "mt-0.5 text-12",
                        dark ? "text-[var(--ink-on-dark-muted)]" : "text-[var(--muted)]"
                      )}
                    >
                      + {product.gstRate}% GST
                    </p>
                  )}
                </div>
                <span
                  className={cn(
                    "shrink-0 text-12 font-semibold",
                    dark ? "text-[var(--accent-on-dark)]" : "text-[var(--accent)]"
                  )}
                >
                  View &rsaquo;
                </span>
              </div>
            ) : (
              <span
                className={cn(
                  "text-14",
                  dark ? "text-[var(--accent-on-dark)]" : "text-[var(--accent)]"
                )}
              >
                View specifications &rsaquo;
              </span>
            )}
          </div>
        </Link>
      </div>

      {/* Quick-View Modal */}
      <AnimatePresence>
        {quickViewOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10005] flex items-center justify-center bg-black/55 p-4"
            onClick={() => setQuickViewOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={SPRING_SMOOTH}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 text-[var(--ink)]"
            >
              <button
                type="button"
                aria-label="Close quick view"
                onClick={() => setQuickViewOpen(false)}
                className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full text-[var(--muted)] hover:bg-[var(--surface-alt)]"
              >
                <X size={18} />
              </button>

              <div className="flex items-start gap-4">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[12px] bg-[var(--surface-alt)] p-3">
                  {product.images?.[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <Package size={28} className="text-[var(--ink-muted)]" />
                  )}
                </div>
                <div className="min-w-0 flex-1 pr-6">
                  <span className="font-mono text-11 text-[var(--accent)]">
                    {product.sku} · HSN {product.hsnCode}
                  </span>
                  <h3 className="mt-1 text-lg font-semibold text-[var(--ink)]">
                    {product.name}
                  </h3>
                  <p className="mt-1 text-12 text-[var(--muted)]">
                    {product.category.name} · {product.gstRate}% GST
                  </p>
                </div>
              </div>

              {product.description && (
                <ProductDescriptionStack
                  description={product.description}
                  compact
                  className="mt-4 max-h-40 overflow-y-auto"
                />
              )}

              {firstVariant && (
                <div className="mt-5 rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)] p-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-13 font-medium text-[var(--muted)]">
                      {firstVariant.packLabel} (MOQ {firstVariant.moqPacks})
                    </span>
                    <span className="tnum text-xl font-semibold text-[var(--ink)]">
                      {formatCurrency(firstVariant.baseBuyerPrice)}
                    </span>
                  </div>
                  {hasBulkDiscount && (
                    <div className="mt-1 text-12 font-semibold text-[var(--sig-ok-fg)]">
                      Volume slab from {formatCurrency(lowestSlab)} / box
                    </div>
                  )}
                </div>
              )}

              <div className="mt-5 flex flex-wrap gap-3">
                {firstVariant && (
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    loading={adding}
                    onClick={handleQuickAdd}
                    className="flex-1"
                  >
                    <ShoppingBag size={15} /> Add MOQ ({firstVariant.moqPacks})
                  </Button>
                )}
                <Button asChild variant="secondary" size="md" className="flex-1">
                  <Link href={`/products/${product.slug}`}>Full Specifications</Link>
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
