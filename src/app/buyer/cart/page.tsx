"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2, ShieldCheck, ArrowRight, ShoppingCart, Truck, Plus, Minus } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { TechnicalLabel } from "@/components/ui/technical";
import { toast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/utils";
import { roundToPaise } from "@/lib/pricing/round";

interface CartItemView {
  cartItemId: string;
  variantId: string;
  productSlug: string;
  productName: string;
  supplierName: string;
  packLabel: string;
  hsnCode: string;
  gstRate: number;
  moqPacks: number;
  packsQty: number;
  buyerUnitPrice: number;
  tierLabel: string;
  lineSubtotal: number;
  lineGstAmount: number;
  lineTotal: number;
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
  const [cart, setCart] = useState<CartPayload | null>(null);
  const [paymentMode, setPaymentMode] = useState<
    "FULL_100" | "ADVANCE_20" | "UPI_MANUAL"
  >("FULL_100");
  const [placing, setPlacing] = useState(false);

  async function loadCart() {
    const res = await fetch("/api/cart");
    if (res.ok) {
      setCart(await res.json());
    }
  }

  useEffect(() => {
    loadCart();
  }, []);

  async function updateQty(variantId: string, packsQty: number) {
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
    }
  }

  async function removeItem(variantId: string) {
    const res = await fetch(
      `/api/cart?variantId=${encodeURIComponent(variantId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setCart(await res.json());
      toast.info("Removed from cart");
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
    <div className="mx-seller flex min-h-screen flex-col bg-[#F5F5F7] text-mx-black">
      <Navbar />

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 md:px-8">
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

        {!cart ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="skeleton h-64 lg:col-span-8" />
            <div className="skeleton h-80 lg:col-span-4" />
          </div>
        ) : cart.items.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="Your B2B cart is empty"
            description="Browse box-packed hardware, fasteners, plywood, and sanitaryware to build your wholesale order."
            action={
              <Button asChild variant="brand" size="md" iconRight={<ArrowRight size={15} />}>
                <Link href="/products">Browse Wholesale Catalog</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Column: Items & Supplier Split */}
            <div className="space-y-4 lg:col-span-8">
              {cart.items.map((item) => (
                <Card key={item.cartItemId} pad="md">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <TechnicalLabel>
                          HSN {item.hsnCode} · {item.gstRate}% GST
                        </TechnicalLabel>
                        <span
                          data-tone="ok"
                          className="rounded-sm border border-[var(--tone-bd)] bg-[var(--tone-bg)] px-2 py-0.5 text-12 font-semibold text-[var(--tone-fg)]"
                        >
                          {item.tierLabel}
                        </span>
                      </div>

                      <Link
                        href={`/products/${item.productSlug}`}
                        className="mt-2 block text-base font-semibold text-mx-black hover:text-mx-red"
                      >
                        {item.productName}
                      </Link>
                      <p className="mt-0.5 text-xs text-[var(--muted)]">
                        {item.packLabel} · Supplier: {item.supplierName}
                      </p>
                      <p className="mt-1 tnum text-xs font-semibold text-mx-black">
                        {formatCurrency(item.buyerUnitPrice)} / box + GST
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex items-center rounded-sm border border-[var(--line)] bg-white">
                        <button
                          type="button"
                          onClick={() =>
                            updateQty(
                              item.variantId,
                              Math.max(item.moqPacks, item.packsQty - item.moqPacks)
                            )
                          }
                          className="grid h-9 w-9 place-items-center hover:bg-[#F5F5F7]"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="tnum w-10 text-center text-sm font-semibold">
                          {item.packsQty}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQty(item.variantId, item.packsQty + item.moqPacks)
                          }
                          className="grid h-9 w-9 place-items-center hover:bg-[#F5F5F7]"
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      <div className="min-w-[100px] text-right">
                        <p className="tnum text-sm font-semibold text-mx-black">
                          {formatCurrency(item.lineSubtotal)}
                        </p>
                        <p className="tnum text-[11px] text-[var(--muted)]">
                          +{formatCurrency(item.lineGstAmount)} GST
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.variantId)}
                        className="rounded-sm p-2 text-[var(--muted)] transition-colors hover:bg-red-50 hover:text-[var(--sig-danger-fg)]"
                        aria-label="Remove item"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </Card>
              ))}

              {/* Multi-Supplier Dropship Split */}
              <Card pad="md">
                <div className="flex items-center gap-2 text-sm font-semibold text-mx-black">
                  <Truck size={16} className="text-mx-red" />
                  Dropship Dispatch Split ({cart.supplierGroups.length} Warehouse
                  {cart.supplierGroups.length > 1 ? "s" : ""})
                </div>
                <div className="mt-3 space-y-2 text-xs">
                  {cart.supplierGroups.map((g) => (
                    <div
                      key={g.supplierId}
                      className="flex items-center justify-between rounded-sm border border-[var(--border-subtle)] bg-[#FAFAFB] px-3.5 py-2.5"
                    >
                      <span>
                        <span className="font-semibold text-mx-black">
                          {g.supplierName}
                        </span>{" "}
                        · {g.itemsCount} SKU · {g.weightKg} kg
                      </span>
                      <span className="tnum font-semibold text-mx-black">
                        Freight: {formatCurrency(g.shippingCost)}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* Right Column: Tax Breakdown & Payment Mode */}
            <div className="lg:col-span-4">
              <Card pad="lg" elevation="raised">
                <h2 className="text-base font-semibold text-mx-black">
                  GST &amp; Order Summary
                </h2>
                <div className="mt-4 space-y-2 text-xs text-[var(--muted)]">
                  <div className="flex justify-between">
                    <span>Taxable Subtotal</span>
                    <span className="tnum font-semibold text-mx-black">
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
                  <div className="flex justify-between border-t border-[var(--line)] pt-3 text-base font-semibold text-mx-black">
                    <span>Grand Total</span>
                    <span className="tnum">{formatCurrency(cart.grandTotal)}</span>
                  </div>
                </div>

                <div className="mt-5 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-mx-black">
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
                      className={`flex cursor-pointer items-center gap-2.5 rounded-sm border px-3 py-2.5 text-xs transition-colors ${
                        paymentMode === mode
                          ? "border-mx-red bg-mx-red/5 font-semibold text-mx-black"
                          : "border-[var(--line)] bg-white text-[var(--muted)] hover:border-mx-black"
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
                  variant="brand"
                  size="lg"
                  block
                  loading={placing}
                  onClick={handleCheckout}
                  icon={<ShieldCheck size={16} />}
                  className="mt-5 rounded-sm font-semibold"
                >
                  Place Order · {formatCurrency(payableNow)}
                </Button>
              </Card>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
