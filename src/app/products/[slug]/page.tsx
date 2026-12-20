"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ShoppingBag,
  CheckCircle2,
  Plus,
  Minus,
  Package,
  Truck,
  ChevronLeft,
  ChevronRight,
  Tag,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { useCartDrawer } from "@/components/cart/cart-context";
import { formatCurrency } from "@/lib/utils";
import { roundToPaise } from "@/lib/pricing/round";

interface PricingSlab {
  id: string;
  minPacks: number;
  maxPacks: number | null;
  buyerUnitPrice: number;
}

interface ProductVariant {
  id: string;
  variantSku: string;
  packLabel: string;
  sizeSpec: string | null;
  unitsPerPack: number;
  moqPacks: number;
  baseBuyerPrice: number;
  mrp: number | null;
  weightGrams: number;
  lengthCm: number;
  breadthCm: number;
  heightCm: number;
  stockPacks: number;
  pricingSlabs: PricingSlab[];
}

interface ProductDetail {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string | null;
  description: string | null;
  hsnCode: string;
  gstRate: number;
  material: string | null;
  finish: string | null;
  images: string[];
  category: { id: string; name: string; slug: string };
  supplier: { firmName: string; supplierCode: string };
  variants: ProductVariant[];
}

interface PinCheckResult {
  serviceable: boolean;
  pincode: string;
  courierName: string | null;
  cheapestRate: number | null;
  estimatedDays: number | null;
  error?: string;
}

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { openCart, refreshCart } = useCartDrawer();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [packsQty, setPacksQty] = useState(1);
  const [selectedImgIdx, setSelectedImgIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Shiprocket pincode delivery/rate check
  const [pincode, setPincode] = useState("");
  const [pinLoading, setPinLoading] = useState(false);
  const [pinResult, setPinResult] = useState<PinCheckResult | null>(null);

  useEffect(() => {
    fetch(`/api/products/${slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.product) {
          setProduct(d.product);
          const first = d.product.variants?.[0];
          if (first) {
            setSelectedVariantId(first.id);
            setPacksQty(first.moqPacks);
          }
        }
      })
      .catch(() => {});
  }, [slug]);

  const variant =
    product?.variants.find((v) => v.id === selectedVariantId) ??
    product?.variants[0];

  const activeSlab = variant?.pricingSlabs.find(
    (s) =>
      s.minPacks <= packsQty && (s.maxPacks === null || packsQty <= s.maxPacks)
  );

  const unitPrice = activeSlab?.buyerUnitPrice ?? variant?.baseBuyerPrice ?? 0;
  const exGstSubtotal = roundToPaise(unitPrice * packsQty);
  const gstAmount = product
    ? roundToPaise((exGstSubtotal * product.gstRate) / 100)
    : 0;
  const totalWithGst = roundToPaise(exGstSubtotal + gstAmount);
  const totalSavings = variant
    ? roundToPaise(Math.max(0, variant.baseBuyerPrice - unitPrice) * packsQty)
    : 0;

  const gallery = product?.images ?? [];

  async function handleCheckPincode(e: React.FormEvent) {
    e.preventDefault();
    const pin = pincode.replace(/\D/g, "");
    if (!/^\d{6}$/.test(pin)) {
      toast.error("Invalid pincode", "Enter a valid 6-digit Indian delivery pincode.");
      return;
    }
    setPinLoading(true);
    try {
      const res = await fetch(`/api/shipping/serviceability?pincode=${pin}`);
      const data = await res.json();
      setPinResult(data);
    } catch {
      toast.error("Unable to check delivery", "Please try again shortly.");
    } finally {
      setPinLoading(false);
    }
  }

  async function handleAddToCart() {
    if (!variant) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId: variant.id, packsQty }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          toast.info("Sign in required", "Please sign in as a B2B Buyer to add boxes to your cart.");
          router.push(`/login?next=/products/${slug}`);
          return;
        }
        toast.error("Could not add to cart", data.error || "Please check MOQ and stock.");
      } else {
        await refreshCart();
        openCart();
        toast.success(
          "Added to Cart",
          `${packsQty} box(es) · ${variant.packLabel}`
        );
      }
    } catch {
      toast.error("Network error", "Failed to add item to cart.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />

      <main id="main" className="flex-1">
        {!product ? (
          <div className="mx-auto max-w-page px-4 py-12 md:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-2">
              <Skeleton className="aspect-square w-full rounded-[18px]" />
              <div className="space-y-4">
                <Skeleton className="h-10 w-3/4" />
                <Skeleton className="h-24 w-full rounded-[18px]" />
                <Skeleton className="h-48 w-full rounded-[18px]" />
              </div>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-page px-4 py-8 md:px-6 md:py-12 lg:px-8">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 text-12 text-[var(--muted)]">
              <Link href="/" className="hover:text-[var(--accent)]">Home</Link>
              <span>/</span>
              <Link href={`/categories/${product.category.slug}`} className="hover:text-[var(--accent)]">
                {product.category.name}
              </Link>
              <span>/</span>
              <span className="text-[var(--ink)]">{product.name}</span>
            </nav>

            <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
              {/* Left: Image Gallery (`cdn.dropply.in`) */}
              <div>
                <div className="relative aspect-square overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)]">
                  {gallery[selectedImgIdx] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={gallery[selectedImgIdx]}
                      alt={product.name}
                      className="h-full w-full object-contain p-8"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center text-center">
                      <Package size={56} strokeWidth={1.25} className="text-[var(--ink-muted)]" />
                      <span className="mt-3 font-mono text-12 uppercase tracking-wide text-[var(--muted)]">
                        {variant?.variantSku || product.sku}
                      </span>
                    </div>
                  )}

                  {gallery.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Previous image"
                        onClick={() =>
                          setSelectedImgIdx((i) => (i - 1 + gallery.length) % gallery.length)
                        }
                        className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-[var(--surface-chip)]/70 text-[var(--ink)] transition-opacity hover:opacity-100"
                      >
                        <ChevronLeft size={18} />
                      </button>
                      <button
                        type="button"
                        aria-label="Next image"
                        onClick={() =>
                          setSelectedImgIdx((i) => (i + 1) % gallery.length)
                        }
                        className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-[var(--surface-chip)]/70 text-[var(--ink)] transition-opacity hover:opacity-100"
                      >
                        <ChevronRight size={18} />
                      </button>
                    </>
                  )}
                </div>

                {gallery.length > 1 && (
                  <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
                    {gallery.map((src, idx) => (
                      <button
                        key={src + idx}
                        type="button"
                        onClick={() => setSelectedImgIdx(idx)}
                        className={`h-20 w-20 shrink-0 overflow-hidden rounded-sm border bg-[var(--surface-alt)] p-2 ${
                          idx === selectedImgIdx
                            ? "border-2 border-[var(--accent-focus)]"
                            : "border-[var(--border)]"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt="" className="h-full w-full object-contain" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Specs */}
                {variant && (
                  <Card surface="alt" pad="md" className="mt-6">
                    <h2 className="mb-3 text-14 font-semibold text-[var(--ink)]">
                      Carton &amp; GST Specifications
                    </h2>
                    <dl className="divide-y divide-[var(--border)] text-14">
                      {[
                        ["Master SKU", product.sku],
                        ["Variant SKU", variant.variantSku],
                        ["HSN / GST", `${product.hsnCode} · ${product.gstRate}%`],
                        ["Pack Label", variant.packLabel],
                        ["Units per Box", `${variant.unitsPerPack} pcs`],
                        ["Box Weight", `${(variant.weightGrams / 1000).toFixed(2)} kg`],
                        ["Dimensions", `${variant.lengthCm} × ${variant.breadthCm} × ${variant.heightCm} cm`],
                        ...(product.material ? [["Material", product.material]] : []),
                        ...(product.finish ? [["Finish", product.finish]] : []),
                      ].map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-4 py-2.5">
                          <dt className="text-[var(--muted)]">{k}</dt>
                          <dd className="font-mono text-12 font-semibold text-[var(--ink)]">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </Card>
                )}
              </div>

              {/* Right: Configurator, Slab Table, Shiprocket PIN Check & Add to Cart */}
              <div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="neutral">{product.category.name}</Badge>
                  <Badge variant="neutral" className="font-mono">HSN {product.hsnCode}</Badge>
                  <Badge variant="neutral">{product.gstRate}% GST</Badge>
                </div>

                <h1 className="mt-4 text-[clamp(28px,3.6vw,40px)] font-semibold leading-[1.1] tracking-tight text-[var(--ink)]">
                  {product.name}
                </h1>
                {product.brand && (
                  <p className="mt-2 text-14 text-[var(--muted)]">
                    Brand: <span className="font-semibold text-[var(--ink)]">{product.brand}</span>
                  </p>
                )}
                {product.description && (
                  <p className="mt-4 text-17 leading-[1.47] text-[var(--ink-muted-80)]">
                    {product.description}
                  </p>
                )}

                {/* Box Variant Selector (DESIGN.md configurator chips) */}
                <div className="mt-8">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-14 font-semibold text-[var(--ink)]">
                      1. Select Box Variant
                    </h2>
                    {variant && (
                      <Badge tone={variant.stockPacks >= variant.moqPacks ? "ok" : "warn"}>
                        {variant.stockPacks >= variant.moqPacks
                          ? `${variant.stockPacks} boxes in stock`
                          : "Low / Out of stock"}
                      </Badge>
                    )}
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {product.variants.map((v) => {
                      const selected = v.id === variant?.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setSelectedVariantId(v.id);
                            setPacksQty(v.moqPacks);
                          }}
                          className={`rounded-pill border bg-white px-4 py-3 text-left transition-colors ${
                            selected
                              ? "border-2 border-[var(--accent-focus)]"
                              : "border-[var(--border)] hover:border-[var(--ink)]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-14 font-semibold text-[var(--ink)]">
                              {v.packLabel}
                            </span>
                            <span className="text-14 font-semibold tnum text-[var(--ink)]">
                              {formatCurrency(v.baseBuyerPrice)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-12 text-[var(--muted)]">
                            MOQ {v.moqPacks} box{v.sizeSpec ? ` · ${v.sizeSpec}` : ""}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Slab Pricing Table */}
                {variant && variant.pricingSlabs.length > 0 && (
                  <div className="mt-8">
                    <h2 className="mb-3 flex items-center gap-1.5 text-14 font-semibold text-[var(--ink)]">
                      <Tag size={14} className="text-[var(--accent)]" />
                      2. Wholesale Slab Pricing (Ex-GST / Box)
                    </h2>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Quantity Tier</TableHead>
                          <TableHead className="text-right">Rate / Box</TableHead>
                          <TableHead className="text-right">Savings</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {variant.pricingSlabs.map((slab) => {
                          const isCurrent = activeSlab?.id === slab.id;
                          const label =
                            slab.maxPacks !== null
                              ? `${slab.minPacks}–${slab.maxPacks} boxes`
                              : `${slab.minPacks}+ boxes`;
                          const pct =
                            variant.baseBuyerPrice > 0
                              ? Math.round(
                                  ((variant.baseBuyerPrice - slab.buyerUnitPrice) /
                                    variant.baseBuyerPrice) *
                                    100
                                )
                              : 0;
                          return (
                            <TableRow
                              key={slab.id}
                              onClick={() =>
                                setPacksQty(
                                  Math.max(
                                    variant.moqPacks,
                                    Math.ceil(slab.minPacks / variant.moqPacks) *
                                      variant.moqPacks
                                  )
                                )
                              }
                              className={`cursor-pointer ${
                                isCurrent ? "bg-[var(--accent-soft)]" : ""
                              }`}
                            >
                              <TableCell className="font-semibold">
                                {label}
                                {isCurrent && (
                                  <Badge variant="accent" className="ml-2">
                                    Active
                                  </Badge>
                                )}
                              </TableCell>
                              <TableCell className="text-right font-semibold tnum">
                                {formatCurrency(slab.buyerUnitPrice)}
                              </TableCell>
                              <TableCell className="text-right font-semibold tnum text-[var(--sig-ok-fg)]">
                                {pct > 0 ? `${pct}% off` : "Base"}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}

                {/* Buy Panel */}
                {variant && (
                  <Card surface="alt" pad="md" className="mt-8">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-14 font-semibold text-[var(--ink)]">
                          Quantity (Boxes)
                        </p>
                        <p className="text-12 text-[var(--muted)]">
                          MOQ {variant.moqPacks} · Step {variant.moqPacks}
                        </p>
                      </div>

                      <div className="inline-flex items-center rounded-pill border border-[var(--border)] bg-white">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() =>
                            setPacksQty((q) => Math.max(variant.moqPacks, q - variant.moqPacks))
                          }
                          className="grid h-10 w-10 place-items-center rounded-l-pill hover:bg-[var(--surface-alt)]"
                        >
                          <Minus size={15} />
                        </button>
                        <span className="min-w-[3.5rem] text-center text-14 font-semibold tnum">
                          {packsQty}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => setPacksQty((q) => q + variant.moqPacks)}
                          className="grid h-10 w-10 place-items-center rounded-r-pill hover:bg-[var(--surface-alt)]"
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                    </div>

                    <dl className="mt-5 space-y-2 border-t border-[var(--border)] pt-4 text-14">
                      <div className="flex justify-between text-[var(--muted)]">
                        <dt>
                          {packsQty} × {formatCurrency(unitPrice)} (ex. GST)
                        </dt>
                        <dd className="font-semibold tnum text-[var(--ink)]">
                          {formatCurrency(exGstSubtotal)}
                        </dd>
                      </div>
                      <div className="flex justify-between text-[var(--muted)]">
                        <dt>GST ({product.gstRate}%)</dt>
                        <dd className="tnum text-[var(--ink)]">{formatCurrency(gstAmount)}</dd>
                      </div>
                      {totalSavings > 0 && (
                        <div className="flex justify-between font-semibold text-[var(--sig-ok-fg)]">
                          <dt>Volume slab savings</dt>
                          <dd className="tnum">−{formatCurrency(totalSavings)}</dd>
                        </div>
                      )}
                      <div className="flex justify-between border-t border-[var(--border)] pt-3 text-17 font-semibold text-[var(--ink)]">
                        <dt>Total (incl. GST)</dt>
                        <dd className="tnum">{formatCurrency(totalWithGst)}</dd>
                      </div>
                    </dl>

                    <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                      <Button
                        variant="primary"
                        size="lg"
                        block
                        loading={submitting}
                        disabled={variant.stockPacks < variant.moqPacks}
                        onClick={handleAddToCart}
                        icon={<ShoppingBag size={17} />}
                      >
                        {variant.stockPacks < variant.moqPacks
                          ? "Out of Stock"
                          : "Add to Cart"}
                      </Button>
                      <Button asChild variant="secondary" size="lg">
                        <Link href="/checkout">Buy Now</Link>
                      </Button>
                    </div>
                  </Card>
                )}

                {/* Shiprocket Pincode Delivery & Rate Check */}
                <Card pad="md" className="mt-6">
                  <h2 className="flex items-center gap-2 text-14 font-semibold text-[var(--ink)]">
                    <Truck size={15} className="text-[var(--accent)]" />
                    Check Delivery &amp; Freight via Shiprocket
                  </h2>
                  <form onSubmit={handleCheckPincode} className="mt-3 flex gap-2">
                    <Input
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="Enter 6-digit pincode"
                      maxLength={6}
                    />
                    <Button type="submit" variant="secondary" loading={pinLoading}>
                      Check
                    </Button>
                  </form>
                  {pinResult && (
                    <div className="mt-3 flex items-start gap-2 text-14">
                      {pinResult.serviceable ? (
                        <>
                          <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--sig-ok-fg)]" />
                          <p className="text-[var(--ink)]">
                            Deliverable to <strong className="font-mono">{pinResult.pincode}</strong>
                            {pinResult.courierName ? ` via ${pinResult.courierName}` : ""}
                            {pinResult.estimatedDays ? ` · Est. ${pinResult.estimatedDays} days` : ""}
                            {pinResult.cheapestRate ? ` · From ${formatCurrency(pinResult.cheapestRate)}` : ""}
                          </p>
                        </>
                      ) : (
                        <p className="text-[var(--sig-danger-fg)]">
                          {pinResult.error || `Not serviceable for ${pinResult.pincode}.`}
                        </p>
                      )}
                    </div>
                  )}
                </Card>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
