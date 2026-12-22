"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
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
  ShieldCheck,
  RotateCcw,
  Star,
  Heart,
  Share2,
  Check,
  Maximize2,
  MessageSquare,
  X,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import {
  StoreProductCard,
  type StorefrontProductCardData,
} from "@/components/store/product-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import {
  BreadcrumbJsonLd,
  JsonLd,
  WebPageJsonLd,
  buildReturnPolicySchema,
  buildShippingDetailsSchema,
} from "@/components/seo/json-ld";
import { RevealSection } from "@/components/motion/creative-effects";
import { EASE_EXPO, SPRING_SNAPPY, SPRING_SMOOTH } from "@/lib/motion";
import { formatCurrency } from "@/lib/utils";
import { roundToPaise } from "@/lib/pricing/round";

export interface PdpPricingSlab {
  id: string;
  minPacks: number;
  maxPacks: number | null;
  buyerUnitPrice: number;
}

export interface PdpVariant {
  id: string;
  variantSku: string;
  packLabel: string;
  sizeSpec: string | null;
  finish: string | null;
  color: string | null;
  unitsPerPack: number;
  moqPacks: number;
  baseBuyerPrice: number;
  mrp: number | null;
  weightGrams: number;
  lengthCm: number;
  breadthCm: number;
  heightCm: number;
  stockPacks: number;
  imageUrl: string | null;
  pricingSlabs: PdpPricingSlab[];
}

export interface PdpReview {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  verifiedPurchase: boolean;
  createdAt: string;
  userName: string;
}

export interface PdpProductDetail {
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
  warranty: string;
  countryOfOrigin: string;
  images: string[];
  category: { id: string; name: string; slug: string };
  supplier: { firmName: string; supplierCode: string };
  variants: PdpVariant[];
  reviews: PdpReview[];
}

interface PinCheckResult {
  serviceable: boolean;
  pincode: string;
  courierName: string | null;
  cheapestRate: number | null;
  estimatedDays: number | null;
  error?: string;
}

export function ProductDetailClient({
  product,
  compatibleProducts,
}: {
  product: PdpProductDetail;
  compatibleProducts: StorefrontProductCardData[];
}) {
  const router = useRouter();
  const { openCart, refreshCart } = useCartDrawer();

  const [selectedVariantId, setSelectedVariantId] = useState(
    product.variants[0]?.id ?? ""
  );
  const [packsQty, setPacksQty] = useState(product.variants[0]?.moqPacks ?? 1);
  const [selectedImgIdx, setSelectedImgIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [addedSuccess, setAddedSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "specs" | "packaging" | "supplier" | "reviews"
  >("specs");

  const [pincode, setPincode] = useState("");
  const [pinLoading, setPinLoading] = useState(false);
  const [pinResult, setPinResult] = useState<PinCheckResult | null>(null);

  const variant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0];

  const gallery = useMemo(() => {
    const imgs = [...product.images];
    if (variant?.imageUrl && !imgs.includes(variant.imageUrl)) {
      imgs.unshift(variant.imageUrl);
    }
    return imgs;
  }, [product.images, variant?.imageUrl]);

  const activeSlab = variant?.pricingSlabs.find(
    (s) =>
      s.minPacks <= packsQty && (s.maxPacks === null || packsQty <= s.maxPacks)
  );

  const unitPrice = activeSlab?.buyerUnitPrice ?? variant?.baseBuyerPrice ?? 0;
  const exGstSubtotal = roundToPaise(unitPrice * packsQty);
  const gstAmount = roundToPaise((exGstSubtotal * product.gstRate) / 100);
  const totalWithGst = roundToPaise(exGstSubtotal + gstAmount);
  const totalSavings = variant
    ? roundToPaise(Math.max(0, variant.baseBuyerPrice - unitPrice) * packsQty)
    : 0;

  const isOutOfStock = !variant || variant.stockPacks <= 0;

  const reviews = product.reviews;
  const ratingStats = useMemo(() => {
    if (reviews.length === 0) return null;
    const counts = [0, 0, 0, 0, 0];
    for (const r of reviews) {
      const idx = Math.min(5, Math.max(1, Math.round(r.rating))) - 1;
      counts[idx] += 1;
    }
    const avg = Number(
      (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    );
    return { counts, total: reviews.length, avg };
  }, [reviews]);

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast.success("Link copied", "Product URL copied to clipboard.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Copy failed", "Copy the URL from your browser address bar.");
    }
  }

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
    if (!variant || isOutOfStock) return;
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
          router.push(`/login?next=/products/${product.slug}`);
          return;
        }
        toast.error("Could not add to cart", data.error || "Please check MOQ and stock.");
      } else {
        setAddedSuccess(true);
        setTimeout(() => setAddedSuccess(false), 1500);
        await refreshCart();
        openCart();
        toast.success("Added to Cart", `${packsQty} box(es) · ${variant.packLabel}`);
      }
    } catch {
      toast.error("Network error", "Failed to add item to cart.");
    } finally {
      setSubmitting(false);
    }
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://dropply.in";
  const tabs = [
    { key: "specs" as const, label: "Specifications" },
    { key: "packaging" as const, label: "Packaging & Delivery" },
    { key: "supplier" as const, label: "Supplier Details" },
    ...(reviews.length > 0
      ? [{ key: "reviews" as const, label: `Reviews (${reviews.length})` }]
      : []),
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface)] text-[var(--ink)]">
      <Navbar />

      <WebPageJsonLd
        title={`${product.name} | Dropply Enterprises`}
        description={
          product.description ||
          `Wholesale ${product.name} (${product.sku}) in ${product.category.name}.`
        }
        path={`/products/${product.slug}`}
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: product.category.name, path: `/categories/${product.category.slug}` },
          { name: product.name, path: `/products/${product.slug}` },
        ]}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ProductGroup",
          name: product.name,
          productGroupID: product.sku,
          variesBy: ["https://schema.org/size", "https://schema.org/color"],
          brand: {
            "@type": "Brand",
            name: product.brand || "Dropply",
          },
          hasVariant: product.variants.map((v) => ({
            "@type": "Product",
            name: `${product.name} (${v.packLabel})`,
            sku: v.variantSku,
            image: gallery,
            description: product.description || product.name,
            material: product.material || undefined,
            color: v.color || v.finish || product.finish || undefined,
            size: v.sizeSpec || v.packLabel,
            brand: {
              "@type": "Brand",
              name: product.brand || "Dropply",
            },
            offers: {
              "@type": "Offer",
              url: `${appUrl}/products/${product.slug}`,
              priceCurrency: "INR",
              price: v.baseBuyerPrice,
              availability:
                v.stockPacks > 0
                  ? "https://schema.org/InStock"
                  : "https://schema.org/OutOfStock",
              hasMerchantReturnPolicy: buildReturnPolicySchema(),
              shippingDetails: buildShippingDetailsSchema(
                pinResult?.cheapestRate ?? 110
              ),
            },
          })),
          ...(ratingStats
            ? {
                aggregateRating: {
                  "@type": "AggregateRating",
                  ratingValue: ratingStats.avg,
                  reviewCount: ratingStats.total,
                },
              }
            : {}),
          ...(reviews.length > 0
            ? {
                review: reviews.slice(0, 5).map((r) => ({
                  "@type": "Review",
                  author: { "@type": "Person", name: r.userName },
                  datePublished: r.createdAt.slice(0, 10),
                  reviewBody: r.body,
                  reviewRating: {
                    "@type": "Rating",
                    ratingValue: r.rating,
                    bestRating: 5,
                    worstRating: 1,
                  },
                })),
              }
            : {}),
        }}
      />

      <main id="main" className="mx-auto w-full max-w-page flex-1 px-4 py-8 pb-24 md:px-6 md:py-10 lg:px-8">
        {/* Breadcrumb + Utility Actions */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-12 text-[var(--muted)]">
            <Link href="/" className="hover:text-[var(--accent)]">Home</Link>
            <span>/</span>
            <Link href="/categories" className="hover:text-[var(--accent)]">Categories</Link>
            <span>/</span>
            <Link href={`/categories/${product.category.slug}`} className="hover:text-[var(--accent)]">
              {product.category.name}
            </Link>
            <span>/</span>
            <span className="font-medium text-[var(--ink)]">{product.name}</span>
          </nav>

          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              transition={SPRING_SNAPPY}
              onClick={() => setWishlisted((w) => !w)}
              aria-label={wishlisted ? "Remove from saved" : "Save product"}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-12 font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
            >
              <Heart size={14} className={wishlisted ? "fill-rose-500 text-rose-500" : ""} />
              {wishlisted ? "Saved" : "Save"}
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              transition={SPRING_SNAPPY}
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-12 font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
            >
              {copied ? <Check size={14} className="text-[var(--sig-ok-fg)]" /> : <Share2 size={14} />}
              {copied ? "Copied" : "Copy link"}
            </motion.button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Gallery */}
          <div className="lg:col-span-6">
            <div className="sticky top-20">
              <div className="group relative aspect-square overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--surface-alt)]">
                <AnimatePresence mode="wait">
                  {gallery[selectedImgIdx] ? (
                    <motion.img
                      key={gallery[selectedImgIdx]}
                      src={gallery[selectedImgIdx]}
                      alt={`${product.name} — view ${selectedImgIdx + 1}`}
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      transition={{ duration: 0.25, ease: EASE_EXPO }}
                      className="h-full w-full object-contain p-8 transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center text-center">
                      <Package size={56} strokeWidth={1.25} className="text-[var(--ink-muted)]" />
                      <span className="mt-3 font-mono text-12 uppercase tracking-wide text-[var(--muted)]">
                        {variant?.variantSku || product.sku}
                      </span>
                    </div>
                  )}
                </AnimatePresence>

                {gallery[selectedImgIdx] && (
                  <button
                    type="button"
                    aria-label="Zoom product image"
                    onClick={() => setLightboxOpen(true)}
                    className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)]/90 text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    <Maximize2 size={15} />
                  </button>
                )}

                {gallery.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous image"
                      onClick={() =>
                        setSelectedImgIdx((i) => (i - 1 + gallery.length) % gallery.length)
                      }
                      className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)]/90 text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      type="button"
                      aria-label="Next image"
                      onClick={() =>
                        setSelectedImgIdx((i) => (i + 1) % gallery.length)
                      }
                      className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)]/90 text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </>
                )}
              </div>

              {gallery.length > 1 && (
                <div className="mt-4 flex flex-wrap gap-3">
                  {gallery.map((img, i) => (
                    <button
                      key={img + i}
                      type="button"
                      onClick={() => setSelectedImgIdx(i)}
                      className={`h-20 w-20 overflow-hidden rounded-[12px] border bg-[var(--surface-alt)] p-2 transition-all ${
                        selectedImgIdx === i
                          ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/20"
                          : "border-[var(--border)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img}
                        alt={`${product.name} thumbnail ${i + 1}`}
                        loading="lazy"
                        className="h-full w-full object-contain"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Purchase & B2B Details */}
          <div className="lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral">{product.category.name}</Badge>
              {product.brand && (
                <Link href={`/products?brand=${encodeURIComponent(product.brand)}`}>
                  <Badge variant="accent">{product.brand}</Badge>
                </Link>
              )}
              <span className="font-mono text-12 text-[var(--muted)]">
                HSN {product.hsnCode} · {product.gstRate}% GST
              </span>
            </div>

            <h1 className="mt-3 text-title-sm font-semibold tracking-tight text-[var(--ink)] md:text-title">
              {product.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-3 text-13">
              {ratingStats && (
                <button
                  type="button"
                  onClick={() => setActiveTab("reviews")}
                  className="inline-flex items-center gap-1.5 font-medium text-[var(--ink)] hover:text-[var(--accent)]"
                >
                  <Star size={15} className="fill-amber-400 text-amber-400" />
                  <span className="tnum font-semibold">{ratingStats.avg}</span>
                  <span className="text-[var(--muted)]">({ratingStats.total} reviews)</span>
                </button>
              )}
              {isOutOfStock ? (
                <Badge variant="tone" tone="danger">Out of Stock</Badge>
              ) : variant.stockPacks <= 5 ? (
                <Badge variant="tone" tone="warn">Low Stock · {variant.stockPacks} packs left</Badge>
              ) : (
                <Badge variant="tone" tone="ok">In Stock · {variant.stockPacks} packs ready</Badge>
              )}
              <span className="text-12 text-[var(--muted)]">
                Supplier: <strong className="text-[var(--ink)]">{product.supplier.firmName}</strong>
              </span>
            </div>

            {product.description && (
              <p className="mt-4 text-body leading-relaxed text-[var(--muted)]">
                {product.description}
              </p>
            )}

            {/* Price Card */}
            <div className="mt-6 rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)] p-5">
              {variant ? (
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <div className="text-12 uppercase tracking-wide text-[var(--muted)]">
                      B2B Pack Price (Ex-GST)
                    </div>
                    <div className="mt-1 flex items-baseline gap-3">
                      <span className="tnum text-3xl font-semibold text-[var(--ink)]">
                        {formatCurrency(unitPrice)}
                      </span>
                      <span className="text-12 text-[var(--muted)]">
                        / {variant.packLabel} ({variant.unitsPerPack} pcs)
                      </span>
                      {variant.mrp && variant.mrp > unitPrice && (
                        <span className="tnum text-14 text-[var(--muted)] line-through">
                          MRP {formatCurrency(variant.mrp)}
                        </span>
                      )}
                    </div>
                    {variant.unitsPerPack > 1 && (
                      <div className="mt-1 text-12 text-[var(--muted)] tnum">
                        {formatCurrency(roundToPaise(unitPrice / variant.unitsPerPack))} per piece
                      </div>
                    )}
                  </div>
                  <Badge variant="tone" tone="ok">
                    GST ITC {product.gstRate}%
                  </Badge>
                </div>
              ) : (
                <div className="text-14 font-medium text-[var(--ink)]">
                  Custom bulk pricing available —{" "}
                  <Link href={`/contact?subject=quote&sku=${product.sku}`} className="text-[var(--accent)] hover:underline">
                    Request Quote
                  </Link>
                </div>
              )}
            </div>

            {/* Variants */}
            {product.variants.length > 0 && (
              <div className="mt-6">
                <div className="text-14 font-semibold text-[var(--ink)]">
                  Select Pack / Specification
                </div>
                <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                  {product.variants.map((v) => {
                    const isSelected = v.id === variant?.id;
                    const unavailable = v.stockPacks <= 0;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        disabled={unavailable}
                        onClick={() => {
                          setSelectedVariantId(v.id);
                          setPacksQty(v.moqPacks);
                          setSelectedImgIdx(0);
                        }}
                        className={`relative rounded-[14px] border p-3.5 text-left transition-colors ${
                          unavailable
                            ? "cursor-not-allowed border-[var(--border-soft)] bg-[var(--surface-alt)] opacity-55"
                            : isSelected
                              ? "border-[var(--accent)]"
                              : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        {isSelected && (
                          <motion.span
                            layoutId="pdp-variant-highlight"
                            transition={SPRING_SNAPPY}
                            className="pointer-events-none absolute inset-0 rounded-[13px] bg-[var(--accent-soft)]"
                          />
                        )}
                        <div className="relative z-10 flex items-center justify-between gap-2">
                          <span className="text-14 font-semibold text-[var(--ink)]">
                            {v.packLabel}
                          </span>
                          <span className="tnum text-14 font-semibold text-[var(--accent)]">
                            {formatCurrency(v.baseBuyerPrice)}
                          </span>
                        </div>
                        <div className="relative z-10 mt-1 flex flex-wrap gap-x-2 text-12 text-[var(--muted)]">
                          <span>{v.unitsPerPack} pcs</span>
                          {v.sizeSpec && <span>· {v.sizeSpec}</span>}
                          {(v.finish || v.color) && (
                            <span>· {[v.finish, v.color].filter(Boolean).join(" / ")}</span>
                          )}
                          <span>· MOQ {v.moqPacks}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Volume Pricing Slabs */}
            {variant && variant.pricingSlabs.length > 0 && (
              <Card className="mt-6 overflow-hidden">
                <div className="flex items-center gap-2 border-b border-[var(--border)] bg-[var(--surface-alt)] px-4 py-3 text-12 font-semibold uppercase tracking-wide text-[var(--muted)]">
                  <Tag size={14} className="text-[var(--accent)]" />
                  Volume Slab Pricing (Ex-GST)
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Carton Quantity</TableHead>
                      <TableHead className="text-right">Price / Pack</TableHead>
                      <TableHead className="text-right">Savings</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {variant.pricingSlabs.map((slab) => {
                      const active = activeSlab?.id === slab.id;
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
                          className={active ? "bg-[var(--accent-soft)]" : ""}
                        >
                          <TableCell className="tnum font-medium">
                            {slab.minPacks}
                            {slab.maxPacks ? `–${slab.maxPacks}` : "+"} packs
                          </TableCell>
                          <TableCell className="tnum text-right font-semibold">
                            {formatCurrency(slab.buyerUnitPrice)}
                          </TableCell>
                          <TableCell className="tnum text-right text-[var(--sig-ok-fg)]">
                            {pct > 0 ? `${pct}% off` : "Base"}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </Card>
            )}

            {/* Quantity + Add to Cart + Quote */}
            {variant && (
              <div className="mt-6 rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-12 font-medium text-[var(--muted)]">
                      Quantity (MOQ: {variant.moqPacks} packs)
                    </div>
                    <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-[var(--border)] p-1">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={isOutOfStock || packsQty <= variant.moqPacks}
                        onClick={() =>
                          setPacksQty((q) => Math.max(variant.moqPacks, q - 1))
                        }
                        className="grid h-8 w-8 place-items-center rounded-full hover:bg-[var(--surface-alt)] disabled:opacity-40"
                      >
                        <Minus size={14} />
                      </button>
                      <input
                        type="number"
                        min={variant.moqPacks}
                        max={variant.stockPacks}
                        disabled={isOutOfStock}
                        value={packsQty}
                        onChange={(e) => {
                          const v = Number(e.target.value) || variant.moqPacks;
                          setPacksQty(
                            Math.min(
                              Math.max(variant.moqPacks, v),
                              Math.max(variant.moqPacks, variant.stockPacks)
                            )
                          );
                        }}
                        className="tnum w-14 bg-transparent text-center text-14 font-semibold focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={isOutOfStock || packsQty >= variant.stockPacks}
                        onClick={() =>
                          setPacksQty((q) => Math.min(variant.stockPacks, q + 1))
                        }
                        className="grid h-8 w-8 place-items-center rounded-full hover:bg-[var(--surface-alt)] disabled:opacity-40"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-12 text-[var(--muted)]">
                      Total incl. GST ({product.gstRate}%)
                    </div>
                    <div className="tnum text-2xl font-semibold text-[var(--ink)]">
                      {formatCurrency(totalWithGst)}
                    </div>
                    {totalSavings > 0 && (
                      <div className="tnum text-12 font-medium text-[var(--sig-ok-fg)]">
                        Saving {formatCurrency(totalSavings)} on slab pricing
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                  <Button
                    onClick={handleAddToCart}
                    loading={submitting}
                    disabled={isOutOfStock}
                    size="lg"
                    className="flex-1"
                  >
                    {addedSuccess ? (
                      <>
                        <CheckCircle2 size={18} /> Added to Cart
                      </>
                    ) : (
                      <>
                        <ShoppingBag size={18} />{" "}
                        {isOutOfStock ? "Out of Stock" : "Add to Wholesale Cart"}
                      </>
                    )}
                  </Button>
                  <Button asChild variant="secondary" size="lg">
                    <Link href={`/contact?subject=quote&sku=${encodeURIComponent(product.sku)}`}>
                      <MessageSquare size={16} /> Request Quote
                    </Link>
                  </Button>
                </div>
              </div>
            )}

            {/* Pincode Delivery & Shipping Check */}
            <div className="mt-6 rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)] p-5">
              <div className="flex items-center justify-between gap-2 text-14 font-semibold text-[var(--ink)]">
                <span className="flex items-center gap-2">
                  <Truck size={16} className="text-[var(--accent)]" />
                  Delivery &amp; Freight Estimate
                </span>
                <Link href="/shipping-and-delivery" className="text-12 font-medium text-[var(--accent)] hover:underline">
                  Shipping policy
                </Link>
              </div>
              <form onSubmit={handleCheckPincode} className="mt-3 flex gap-2">
                <Input
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="Enter 6-digit delivery pincode"
                  maxLength={6}
                />
                <Button type="submit" variant="secondary" loading={pinLoading}>
                  Check
                </Button>
              </form>
              {pinResult && (
                <div className="mt-3 text-12">
                  {pinResult.serviceable ? (
                    <div className="flex items-center gap-2 text-[var(--sig-ok-fg)]">
                      <CheckCircle2 size={15} />
                      <span>
                        Serviceable ({pinResult.pincode}) · Est.{" "}
                        {pinResult.estimatedDays ?? 3}–{(pinResult.estimatedDays ?? 3) + 2} days
                        {pinResult.cheapestRate != null
                          ? ` · Shipping from ${formatCurrency(pinResult.cheapestRate)}`
                          : ""}
                      </span>
                    </div>
                  ) : (
                    <div className="text-[var(--sig-danger-fg)]">
                      {pinResult.error || "Currently not serviceable at this pincode."}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Trust Links */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Link
                href="/returns-and-exchanges"
                className="flex items-start gap-3 rounded-[14px] border border-[var(--border)] p-3.5 transition-colors hover:border-[var(--accent)]"
              >
                <RotateCcw size={18} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                <div>
                  <div className="text-13 font-semibold text-[var(--ink)]">Returns &amp; Exchanges</div>
                  <div className="text-12 text-[var(--muted)]">View return policy terms</div>
                </div>
              </Link>
              <Link
                href="/warranty"
                className="flex items-start gap-3 rounded-[14px] border border-[var(--border)] p-3.5 transition-colors hover:border-[var(--accent)]"
              >
                <ShieldCheck size={18} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                <div>
                  <div className="text-13 font-semibold text-[var(--ink)]">{product.warranty}</div>
                  <div className="text-12 text-[var(--muted)]">GST Tax Invoice included</div>
                </div>
              </Link>
            </div>
          </div>
        </div>

        {/* Product Information Tabs */}
        <RevealSection className="mt-14 rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-6 md:p-8">
          <div className="flex flex-wrap gap-2 border-b border-[var(--border)] pb-4">
            {tabs.map((t) => {
              const active = activeTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTab(t.key)}
                  className={`relative rounded-full px-4 py-2 text-13 font-semibold transition-colors ${
                    active ? "text-white" : "bg-[var(--surface-alt)] text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="pdp-info-tab"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-full bg-[var(--ink)]"
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: EASE_EXPO }}
              className="mt-6"
            >
              {activeTab === "specs" && (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    { label: "SKU", value: product.sku },
                    { label: "HSN Code & GST", value: `${product.hsnCode} (${product.gstRate}%)` },
                    ...(product.material ? [{ label: "Material", value: product.material }] : []),
                    ...(variant?.finish || product.finish
                      ? [{ label: "Finish", value: variant?.finish || product.finish || "" }]
                      : []),
                    { label: "Country of Origin", value: product.countryOfOrigin || "India" },
                    { label: "Warranty", value: product.warranty },
                  ].map((spec) => (
                    <div key={spec.label} className="rounded-[12px] bg-[var(--surface-alt)] p-4">
                      <div className="text-12 text-[var(--muted)]">{spec.label}</div>
                      <div className="mt-1 text-14 font-semibold text-[var(--ink)]">{spec.value}</div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === "packaging" && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-[12px] bg-[var(--surface-alt)] p-4">
                    <div className="text-12 text-[var(--muted)]">Carton Dimensions (L×B×H)</div>
                    <div className="mt-1 font-mono text-14 font-semibold text-[var(--ink)]">
                      {variant ? `${variant.lengthCm} × ${variant.breadthCm} × ${variant.heightCm} cm` : "—"}
                    </div>
                  </div>
                  <div className="rounded-[12px] bg-[var(--surface-alt)] p-4">
                    <div className="text-12 text-[var(--muted)]">Carton Weight</div>
                    <div className="mt-1 font-mono text-14 font-semibold text-[var(--ink)]">
                      {variant ? `${(variant.weightGrams / 1000).toFixed(2)} kg` : "—"}
                    </div>
                  </div>
                  <div className="rounded-[12px] bg-[var(--surface-alt)] p-4">
                    <div className="text-12 text-[var(--muted)]">Units per Pack / MOQ</div>
                    <div className="mt-1 font-mono text-14 font-semibold text-[var(--ink)]">
                      {variant ? `${variant.unitsPerPack} pcs · MOQ ${variant.moqPacks}` : "—"}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "supplier" && (
                <div className="rounded-[14px] bg-[var(--surface-alt)] p-5">
                  <div className="text-15 font-semibold text-[var(--ink)]">
                    {product.supplier.firmName}
                  </div>
                  <div className="mt-1 font-mono text-12 text-[var(--muted)]">
                    Supplier Code: {product.supplier.supplierCode}
                  </div>
                  <div className="mt-4">
                    <Link
                      href={`/contact?subject=quote&sku=${encodeURIComponent(product.sku)}`}
                      className="text-13 font-semibold text-[var(--accent)] hover:underline"
                    >
                      Send Bulk Enquiry to Trade Desk &rarr;
                    </Link>
                  </div>
                </div>
              )}

              {activeTab === "reviews" && reviews.length > 0 && (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)] p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-14 font-semibold text-[var(--ink)]">{rev.userName}</span>
                          {rev.verifiedPurchase && (
                            <Badge variant="tone" tone="ok">Verified Purchase</Badge>
                          )}
                        </div>
                        <span className="text-12 text-[var(--muted)]">
                          {new Date(rev.createdAt).toLocaleDateString("en-IN")}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-amber-400">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} size={13} className="fill-current" />
                        ))}
                      </div>
                      {rev.title && (
                        <div className="mt-2 text-14 font-semibold text-[var(--ink)]">{rev.title}</div>
                      )}
                      <p className="mt-1 text-14 text-[var(--muted)]">{rev.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </RevealSection>

        {/* Related Products */}
        {compatibleProducts.length > 0 && (
          <section className="mt-14">
            <RevealSection className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-[var(--ink)]">
                Related SKUs in {product.category.name}
              </h2>
              <Link
                href={`/categories/${product.category.slug}`}
                className="text-13 font-semibold text-[var(--accent)] hover:underline"
              >
                View all &rsaquo;
              </Link>
            </RevealSection>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {compatibleProducts.map((cp, idx) => (
                <RevealSection key={cp.id} delay={idx * 0.05}>
                  <StoreProductCard product={cp} />
                </RevealSection>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Compact Sticky Mobile Purchase Bar */}
      {variant && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--surface)]/95 px-4 py-2.5 backdrop-blur-md md:hidden print:hidden">
          <div>
            <div className="tnum text-16 font-semibold text-[var(--ink)]">
              {formatCurrency(totalWithGst)}
            </div>
            <div className="text-11 text-[var(--muted)]">
              {packsQty} pack(s) incl. GST
            </div>
          </div>
          <Button
            onClick={handleAddToCart}
            loading={submitting}
            disabled={isOutOfStock}
            size="md"
          >
            <ShoppingBag size={15} /> {isOutOfStock ? "Out of Stock" : "Add to Cart"}
          </Button>
        </div>
      )}

      {/* Lightbox Image Zoom Modal */}
      <AnimatePresence>
        {lightboxOpen && gallery[selectedImgIdx] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxOpen(false)}
            className="fixed inset-0 z-[10010] flex items-center justify-center bg-black/80 p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={SPRING_SMOOTH}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[88vh] max-w-3xl overflow-hidden rounded-[20px] bg-white p-6"
            >
              <button
                type="button"
                aria-label="Close zoom"
                onClick={() => setLightboxOpen(false)}
                className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
              >
                <X size={18} />
              </button>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={gallery[selectedImgIdx]}
                alt={product.name}
                className="max-h-[76vh] w-full object-contain"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
}
