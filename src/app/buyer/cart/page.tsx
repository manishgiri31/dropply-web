"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Trash2,
  ShieldCheck,
  ArrowRight,
  ShoppingCart,
  Truck,
  Plus,
  Minus,
  Package,
  RotateCcw,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { TechnicalLabel } from "@/components/ui/technical";
import { toast } from "@/components/ui/toast";
import { useCartDrawer } from "@/components/cart/cart-context";
import { SPRING_SNAPPY } from "@/lib/motion";
import { formatCurrency } from "@/lib/utils";
import { roundToPaise } from "@/lib/pricing/round";

interface CartItemView {
  cartItemId: string;
  variantId: string;
  productSlug: string;
  productName: string;
  supplierName: string;
  packLabel: string;
  sizeSpec?: string | null;
  hsnCode: string;
  gstRate: number;
  moqPacks: number;
  stockPacks: number;
  packsQty: number;
  buyerUnitPrice: number;
  baseBuyerPrice: number;
  tierLabel: string;
  savingsPercent: number;
  lineSubtotal: number;
  lineGstAmount: number;
  lineTotal: number;
  image: string | null;
}

interface CartPayload {
  items: CartItemView[];
  supplierGroups: Array<{
    supplierId: string;
    supplierCode: string;
    supplierName: string;
    itemsCount: number;
    subtotal: number;
    weightKg: number;
    shippingCost: number;
  }>;
  subtotal: number;
  gstAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  placeOfSupply: string;
  isIntraState: boolean;
  shippingCost: number;
  grandTotal: number;
  totalSavings: number;
  totalWeightKg: number;
}

export default function BuyerCartPage() {
  const router = useRouter();
  const { refreshCart } = useCartDrawer();
  const [cart, setCart] = useState<CartPayload | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [mutatingId, setMutatingId] = useState<string | null>(null);
  const [paymentMode, setPaymentMode] = useState<
    "FULL_100" | "ADVANCE_20" | "UPI_MANUAL"
  >("FULL_100");
  const [placing, setPlacing] = useState(false);

  const loadCart = useCallback(async () => {
    setLoadError(false);
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login?next=/buyer/cart");
        return;
      }
      if (!res.ok) {
        setLoadError(true);
        return;
      }
      setCart(await res.json());
    } catch {
      setLoadError(true);
    }
  }, [router]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  async function updateQty(variantId: string, packsQty: number) {
    setMutatingId(variantId);
    try {
      const res = await fetch("/api/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId, packsQty }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Quantity update failed", data.error || "Check MOQ or stock.");
      } else {
        setCart(data);
        await refreshCart();
      }
    } catch {
      toast.error("Network error", "Could not update quantity.");
    } finally {
      setMutatingId(null);
    }
  }

  async function removeItem(variantId: string, name: string) {
    setMutatingId(variantId);
    try {
      const res = await fetch(
        `/api/cart?variantId=${encodeURIComponent(variantId)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setCart(await res.json());
        await refreshCart();
        toast.info("Removed from cart", name);
      } else {
        toast.error("Remove failed", "Could not remove item from cart.");
      }
    } catch {
      toast.error("Network error", "Could not remove item.");
    } finally {
      setMutatingId(null);
    }
  }

  async function handleCheckout() {
    setPlacing(true);
    try {
      const idempotencyKey = crypto.randomUUID();
      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({ paymentMode }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        toast.error("Order failed", orderData.error || "Could not place order");
        return;
      }

      if (paymentMode === "UPI_MANUAL") {
        toast.success(
          `Order ${orderData.order.orderNumber} created`,
          "Submit your UTR reference from the Buyer Portal."
        );
        router.push(`/buyer?newOrder=${orderData.order.id}`);
        return;
      }

      await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: orderData.order.id }),
      });

      toast.success(
        `Order ${orderData.order.orderNumber} created`,
        "Complete payment from your Buyer Portal."
      );
      router.push(`/buyer?newOrder=${orderData.order.id}`);
    } catch {
      toast.error("Checkout failed", "Network error while placing order.");
    } finally {
      setPlacing(false);
    }
  }

  const payableNow =
    cart && paymentMode === "ADVANCE_20"
      ? roundToPaise(cart.grandTotal * 0.2)
      : cart?.grandTotal ?? 0;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface-alt)] text-[var(--ink)]">
      <Navbar />

      <main id="main" className="mx-auto w-full max-w-page flex-1 px-4 py-8 pb-28 md:px-6 lg:px-8">
        <PageHeader
          eyebrow="B2B CHECKOUT"
          title="Wholesale Cart"
          description="Live slab prices, multi-supplier freight grouping, and Haryana (06) / IGST tax calculation."
          breadcrumbs={[
            { label: "Catalog", href: "/products" },
            { label: "Buyer Portal", href: "/buyer" },
            { label: "Cart" },
          ]}
        />

        {loadError ? (
          <EmptyState
            icon={RotateCcw}
            title="Could not load your cart"
            description="There was a temporary issue loading your wholesale cart."
            action={
              <Button variant="primary" onClick={loadCart}>
                Retry
              </Button>
            }
          />
        ) : !cart ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="skeleton h-64 rounded-[18px] lg:col-span-8" />
            <div className="skeleton h-80 rounded-[18px] lg:col-span-4" />
          </div>
        ) : cart.items.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="Your B2B cart is empty"
            description="Browse box-packed hardware, fasteners, plywood, and sanitaryware to build your wholesale order."
            action={
              <Button asChild variant="primary" size="md" iconRight={<ArrowRight size={15} />}>
                <Link href="/products">Browse Wholesale Catalog</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Column: Items & Supplier Split */}
            <div className="space-y-4 lg:col-span-8">
              <AnimatePresence initial={false}>
                {cart.items.map((item) => {
                  const isBusy = mutatingId === item.variantId;
                  const canDecrease = item.packsQty > item.moqPacks;
                  const canIncrease = item.packsQty < item.stockPacks;
                  const hasDiscount = item.buyerUnitPrice < item.baseBuyerPrice;

                  return (
                    <motion.div
                      key={item.cartItemId}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: isBusy ? 0.65 : 1, y: 0 }}
                      exit={{ opacity: 0, x: -24 }}
                      transition={SPRING_SNAPPY}
                    >
                      <Card pad="md" className="bg-[var(--surface)]">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                          <div className="flex min-w-0 items-start gap-4">
                            <Link
                              href={`/products/${item.productSlug}`}
                              className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-[var(--border-soft)] bg-[var(--surface-alt)] p-2"
                            >
                              {item.image ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={item.image}
                                  alt={item.productName}
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                <Package size={24} className="text-[var(--ink-muted)]" />
                              )}
                            </Link>

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <TechnicalLabel>
                                  HSN {item.hsnCode} · {item.gstRate}% GST
                                </TechnicalLabel>
                                <Badge variant="tone" tone={hasDiscount ? "ok" : "neutral"} shape="rect">
                                  {item.tierLabel}
                                  {item.savingsPercent > 0 ? ` · ${item.savingsPercent}% off` : ""}
                                </Badge>
                              </div>

                              <Link
                                href={`/products/${item.productSlug}`}
                                className="mt-2 block text-base font-semibold text-[var(--ink)] hover:text-[var(--accent)]"
                              >
                                {item.productName}
                              </Link>
                              <p className="mt-0.5 text-12 text-[var(--muted)]">
                                {item.packLabel}
                                {item.sizeSpec ? ` · ${item.sizeSpec}` : ""} · MOQ {item.moqPacks} · Supplier: {item.supplierName}
                              </p>
                              <p className="mt-1 tnum text-12 font-semibold text-[var(--ink)]">
                                {formatCurrency(item.buyerUnitPrice)} / box + GST
                                {hasDiscount && (
                                  <span className="ml-1.5 font-normal line-through text-[var(--muted)]">
                                    {formatCurrency(item.baseBuyerPrice)}
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-4 sm:justify-end">
                            <div className="flex items-center rounded-pill border border-[var(--border)] bg-[var(--surface)]">
                              <button
                                type="button"
                                disabled={isBusy || !canDecrease}
                                onClick={() => updateQty(item.variantId, item.packsQty - 1)}
                                aria-label={`Decrease quantity for ${item.productName}`}
                                className="grid h-9 w-9 place-items-center rounded-l-pill hover:bg-[var(--surface-alt)] disabled:opacity-35"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="tnum w-10 text-center text-14 font-semibold">
                                {item.packsQty}
                              </span>
                              <button
                                type="button"
                                disabled={isBusy || !canIncrease}
                                onClick={() => updateQty(item.variantId, item.packsQty + 1)}
                                aria-label={`Increase quantity for ${item.productName}`}
                                className="grid h-9 w-9 place-items-center rounded-r-pill hover:bg-[var(--surface-alt)] disabled:opacity-35"
                              >
                                <Plus size={14} />
                              </button>
                            </div>

                            <div className="min-w-[100px] text-right">
                              <p className="tnum text-14 font-semibold text-[var(--ink)]">
                                {formatCurrency(item.lineSubtotal)}
                              </p>
                              <p className="tnum text-11 text-[var(--muted)]">
                                +{formatCurrency(item.lineGstAmount)} GST
                              </p>
                            </div>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => removeItem(item.variantId, item.productName)}
                              className="rounded-full p-2 text-[var(--muted)] transition-colors hover:bg-[var(--sig-danger-bg)] hover:text-[var(--sig-danger-fg)]"
                              aria-label={`Remove ${item.productName}`}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {/* Multi-Supplier Dropship Split */}
              <Card pad="md" className="bg-[var(--surface)]">
                <div className="flex items-center gap-2 text-14 font-semibold text-[var(--ink)]">
                  <Truck size={16} className="text-[var(--accent)]" />
                  Dropship Dispatch Split ({cart.supplierGroups.length} Warehouse
                  {cart.supplierGroups.length > 1 ? "s" : ""})
                </div>
                <div className="mt-3 space-y-2 text-12">
                  {cart.supplierGroups.map((g) => (
                    <div
                      key={g.supplierId}
                      className="flex items-center justify-between rounded-[10px] border border-[var(--border-soft)] bg-[var(--surface-alt)] px-3.5 py-2.5"
                    >
                      <span>
                        <span className="font-semibold text-[var(--ink)]">
                          {g.supplierName}
                        </span>{" "}
                        · {g.itemsCount} SKU · {g.weightKg} kg
                      </span>
                      <span className="tnum font-semibold text-[var(--ink)]">
                        Freight: {formatCurrency(g.shippingCost)}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>

              <div>
                <Link href="/products" className="text-13 font-semibold text-[var(--accent)] hover:underline">
                  &larr; Continue Shopping
                </Link>
              </div>
            </div>

            {/* Right Column: Tax Breakdown & Payment Mode */}
            <div className="lg:col-span-4">
              <Card pad="lg" elevation="raised" className="sticky top-20 bg-[var(--surface)]">
                <h2 className="text-base font-semibold text-[var(--ink)]">
                  GST &amp; Order Summary
                </h2>
                <div className="mt-4 space-y-2 text-13 text-[var(--muted)]">
                  <div className="flex justify-between">
                    <span>Taxable Subtotal</span>
                    <span className="tnum font-semibold text-[var(--ink)]">
                      {formatCurrency(cart.subtotal)}
                    </span>
                  </div>
                  {cart.isIntraState ? (
                    <>
                      <div className="flex justify-between">
                        <span>CGST (Haryana 06)</span>
                        <span className="tnum">{formatCurrency(cart.cgstAmount)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>SGST (Haryana 06)</span>
                        <span className="tnum">{formatCurrency(cart.sgstAmount)}</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex justify-between">
                      <span>IGST (State {cart.placeOfSupply})</span>
                      <span className="tnum">{formatCurrency(cart.igstAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Estimated Freight ({cart.totalWeightKg} kg)</span>
                    <span className="tnum">{formatCurrency(cart.shippingCost)}</span>
                  </div>
                  {cart.totalSavings > 0 && (
                    <div className="flex justify-between font-semibold text-[var(--sig-ok-fg)]">
                      <span>Slab Savings</span>
                      <span className="tnum">−{formatCurrency(cart.totalSavings)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[var(--border)] pt-3 text-base font-semibold text-[var(--ink)]">
                    <span>Grand Total</span>
                    <span className="tnum">{formatCurrency(cart.grandTotal)}</span>
                  </div>
                </div>

                <div className="mt-5 space-y-2">
                  <p className="text-12 font-semibold uppercase tracking-wider text-[var(--ink)]">
                    Payment Mode
                  </p>
                  {(
                    [
                      ["FULL_100", "100% Prepaid (Razorpay)"],
                      ["ADVANCE_20", "20% Token Advance + 80% Balance"],
                      ["UPI_MANUAL", "Direct UPI Transfer (UTR Verify)"],
                    ] as const
                  ).map(([mode, label]) => (
                    <label
                      key={mode}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-[10px] border px-3 py-2.5 text-12 transition-colors ${
                        paymentMode === mode
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--ink)]"
                          : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMode"
                        checked={paymentMode === mode}
                        onChange={() => setPaymentMode(mode)}
                        className="accent-[var(--accent)]"
                      />
                      {label}
                    </label>
                  ))}
                </div>

                <Button
                  variant="primary"
                  size="lg"
                  block
                  loading={placing}
                  onClick={handleCheckout}
                  icon={<ShieldCheck size={16} />}
                  className="mt-5 font-semibold"
                >
                  Place Order · {formatCurrency(payableNow)}
                </Button>
              </Card>
            </div>
          </div>
        )}
      </main>

      {/* Sticky Mobile Checkout Bar */}
      {cart && cart.items.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--surface)]/95 px-4 py-2.5 backdrop-blur-md lg:hidden print:hidden">
          <div>
            <div className="tnum text-16 font-semibold text-[var(--ink)]">
              {formatCurrency(payableNow)}
            </div>
            <div className="text-11 text-[var(--muted)]">
              {cart.items.length} SKU(s) · incl. GST
            </div>
          </div>
          <Button variant="primary" size="md" loading={placing} onClick={handleCheckout}>
            Place Order
          </Button>
        </div>
      )}

      <Footer />
    </div>
  );
}
