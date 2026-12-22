"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { X, ShoppingBag, Minus, Plus, Trash2, Tag, Package } from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { SPRING_SNAPPY, SPRING_SMOOTH } from "@/lib/motion";
import { useCartDrawer } from "./cart-context";

/**
 * Spring-animated CartDrawer with AnimatePresence, scrollbar-shift prevention,
 * dark-mode token support, and accessible focus management.
 */
export function CartDrawer() {
  const {
    isOpen,
    closeCart,
    user,
    cart,
    itemCount,
    loading,
    mutatingId,
    updateQuantity,
    removeItem,
  } = useCartDrawer();
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    document.addEventListener("keydown", onKey);
    const frame = requestAnimationFrame(() => closeBtnRef.current?.focus());
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = "";
      document.body.style.paddingRight = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen, closeCart]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[10000]">
          {/* Animated Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeCart}
            className="absolute inset-0 bg-black/45"
          />

          {/* Slide-in Drawer Panel */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Wholesale Cart"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={SPRING_SMOOTH}
            className="absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col border-l border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] will-change-transform"
          >
            {/* Header */}
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border)] px-6">
              <div className="flex items-center gap-2.5">
                <ShoppingBag size={18} strokeWidth={1.75} className="text-[var(--ink)]" />
                <h2 className="text-17 font-semibold tracking-body-tight text-[var(--ink)]">
                  Cart
                </h2>
                {itemCount > 0 && (
                  <Badge variant="accent" shape="pill" className="tnum">
                    {itemCount} {itemCount === 1 ? "box" : "boxes"}
                  </Badge>
                )}
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeCart}
                aria-label="Close cart"
                className="grid h-9 w-9 place-items-center rounded-full border border-transparent text-[var(--ink-muted)] transition-colors hover:border-[var(--border)] hover:bg-[var(--surface-alt)] hover:text-[var(--ink)]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="sr-only" aria-live="polite">
              {itemCount} {itemCount === 1 ? "box" : "boxes"} in wholesale cart.
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {!user ? (
                <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                  <div className="mb-4 grid h-14 w-14 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--ink-muted)]">
                    <ShoppingBag size={22} strokeWidth={1.5} />
                  </div>
                  <h3 className="text-17 font-semibold text-[var(--ink)]">
                    Sign in to view your cart
                  </h3>
                  <p className="mt-1.5 max-w-[28ch] text-14 text-[var(--muted)]">
                    Access box-packed wholesale pricing, MOQ slabs, and GST invoicing.
                  </p>
                  <div className="mt-6 flex w-full max-w-xs flex-col gap-2.5">
                    <Button asChild variant="primary" block onClick={closeCart}>
                      <Link href="/login">Sign in</Link>
                    </Button>
                    <Button asChild variant="secondary" block onClick={closeCart}>
                      <Link href="/register/buyer">Register as Buyer</Link>
                    </Button>
                  </div>
                </div>
              ) : user.role !== "BUYER" ? (
                <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                  <div className="mb-4 grid h-14 w-14 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--ink-muted)]">
                    <Package size={22} strokeWidth={1.5} />
                  </div>
                  <h3 className="text-17 font-semibold text-[var(--ink)]">
                    Buyer account required
                  </h3>
                  <p className="mt-1.5 max-w-[30ch] text-14 text-[var(--muted)]">
                    Wholesale cart ordering is available for registered B2B buyer accounts.
                  </p>
                  <Button asChild variant="secondary" className="mt-6" onClick={closeCart}>
                    <Link href="/products">Browse Catalog</Link>
                  </Button>
                </div>
              ) : loading && cart.items.length === 0 ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex gap-4 border-b border-[var(--border-soft)] pb-4">
                      <Skeleton className="h-20 w-20 shrink-0 rounded-sm" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                        <Skeleton className="h-8 w-28" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : cart.items.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex h-full flex-col items-center justify-center py-16 text-center"
                >
                  <div className="mb-4 grid h-14 w-14 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--ink-muted)]">
                    <ShoppingBag size={22} strokeWidth={1.5} />
                  </div>
                  <h3 className="text-17 font-semibold text-[var(--ink)]">
                    Your wholesale cart is empty
                  </h3>
                  <p className="mt-1.5 max-w-[28ch] text-14 text-[var(--muted)]">
                    Add box packs from Hardware, Plywood &amp; Furniture Fittings, or Sanitaryware.
                  </p>
                  <Button asChild variant="primary" className="mt-6" onClick={closeCart}>
                    <Link href="/products">Explore Catalog</Link>
                  </Button>
                </motion.div>
              ) : (
                <ul className="divide-y divide-[var(--border-soft)]">
                  <AnimatePresence initial={false}>
                    {cart.items.map((item) => {
                      const isBusy = mutatingId === item.variantId;
                      const hasSlabDiscount = item.buyerUnitPrice < item.baseBuyerPrice;
                      const canDecrease = item.packsQty > item.moqPacks;
                      const canIncrease = item.packsQty < item.stockPacks;

                      return (
                        <motion.li
                          key={item.cartItemId}
                          layout
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: isBusy ? 0.6 : 1, y: 0 }}
                          exit={{ opacity: 0, x: 24 }}
                          transition={SPRING_SNAPPY}
                          className={cn("flex gap-4 py-4 first:pt-0")}
                        >
                          <Link
                            href={`/products/${item.productSlug}`}
                            onClick={closeCart}
                            className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-[var(--border-soft)] bg-[var(--surface-alt)]"
                          >
                            {item.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.image}
                                alt={item.productName}
                                className="h-full w-full object-contain p-1.5"
                              />
                            ) : (
                              <Package size={22} strokeWidth={1.5} className="text-[var(--ink-muted)]" />
                            )}
                          </Link>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <Link
                                href={`/products/${item.productSlug}`}
                                onClick={closeCart}
                                className="line-clamp-2 text-14 font-semibold leading-snug text-[var(--ink)] hover:text-[var(--accent)]"
                              >
                                {item.productName}
                              </Link>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => removeItem(item.variantId)}
                                aria-label={`Remove ${item.productName}`}
                                className="shrink-0 rounded-full p-1 text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-alt)] hover:text-[var(--sig-danger-fg)]"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>

                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-12 text-[var(--muted)]">
                              <span>{item.packLabel}</span>
                              {item.sizeSpec && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{item.sizeSpec}</span>
                                </>
                              )}
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">MOQ {item.moqPacks}</span>
                            </div>

                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              <Badge
                                variant="tone"
                                tone={hasSlabDiscount ? "ok" : "neutral"}
                                shape="rect"
                                className="inline-flex items-center gap-1"
                              >
                                {hasSlabDiscount && <Tag size={10} aria-hidden="true" />}
                                {item.tierLabel || `${item.packsQty} box tier`}
                                {item.savingsPercent > 0 ? ` · ${item.savingsPercent}% off` : ""}
                              </Badge>
                              <span className="font-mono text-10 text-[var(--ink-muted)]">
                                HSN {item.hsnCode}
                              </span>
                            </div>

                            <div className="mt-3 flex items-center justify-between gap-3">
                              <div className="inline-flex items-center rounded-pill border border-[var(--border)] bg-[var(--surface)]">
                                <button
                                  type="button"
                                  disabled={isBusy || !canDecrease}
                                  onClick={() => updateQuantity(item.variantId, item.packsQty - 1)}
                                  aria-label="Decrease box quantity"
                                  className="grid h-8 w-8 place-items-center rounded-l-pill text-[var(--ink)] transition-colors hover:bg-[var(--surface-alt)] disabled:opacity-35"
                                >
                                  <Minus size={13} />
                                </button>
                                <span className="min-w-[2.25rem] text-center text-12 font-semibold tnum text-[var(--ink)]">
                                  {item.packsQty}
                                </span>
                                <button
                                  type="button"
                                  disabled={isBusy || !canIncrease}
                                  onClick={() => updateQuantity(item.variantId, item.packsQty + 1)}
                                  aria-label="Increase box quantity"
                                  className="grid h-8 w-8 place-items-center rounded-r-pill text-[var(--ink)] transition-colors hover:bg-[var(--surface-alt)] disabled:opacity-35"
                                >
                                  <Plus size={13} />
                                </button>
                              </div>

                              <div className="text-right">
                                <p className="text-14 font-semibold tnum text-[var(--ink)]">
                                  {formatCurrency(item.lineSubtotal)}
                                </p>
                                <p className="text-12 tnum text-[var(--muted)]">
                                  {formatCurrency(item.buyerUnitPrice)}/box
                                  {hasSlabDiscount && (
                                    <span className="ml-1 line-through text-[var(--ink-muted)]">
                                      {formatCurrency(item.baseBuyerPrice)}
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>
                          </div>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {/* Footer Summary + Checkout CTA */}
            {user?.role === "BUYER" && cart.items.length > 0 && (
              <div className="shrink-0 border-t border-[var(--border)] bg-[var(--surface-alt)] px-6 py-5">
                {cart.totalSavings > 0 && (
                  <div className="mb-3 flex items-center justify-between rounded-sm border border-[var(--sig-ok-bd)] bg-[var(--sig-ok-bg)] px-3 py-2 text-12 font-semibold text-[var(--sig-ok-fg)]">
                    <span>Slab discount savings</span>
                    <span className="tnum">−{formatCurrency(cart.totalSavings)}</span>
                  </div>
                )}

                <dl className="space-y-1.5 text-14">
                  <div className="flex items-center justify-between text-[var(--muted)]">
                    <dt>Subtotal (ex. GST)</dt>
                    <dd className="tnum font-semibold text-[var(--ink)]">
                      {formatCurrency(cart.subtotal)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between text-[var(--muted)]">
                    <dt>Estimated GST</dt>
                    <dd className="tnum text-[var(--ink)]">{formatCurrency(cart.gstAmount)}</dd>
                  </div>
                  <div className="flex items-center justify-between border-t border-[var(--border)] pt-2 text-17 font-semibold text-[var(--ink)]">
                    <dt>Estimated Total</dt>
                    <dd className="tnum">{formatCurrency(cart.grandTotal)}</dd>
                  </div>
                </dl>
                <p className="mt-1.5 text-12 text-[var(--muted)]">
                  Shipping &amp; exact tax breakdown calculated at checkout.
                </p>

                <div className="mt-4 flex flex-col gap-2">
                  <Button asChild variant="primary" size="lg" block onClick={closeCart}>
                    <Link href="/buyer/checkout">Proceed to Checkout</Link>
                  </Button>
                  <Button asChild variant="secondary" size="sm" block onClick={closeCart}>
                    <Link href="/buyer/cart">View Full Cart</Link>
                  </Button>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
