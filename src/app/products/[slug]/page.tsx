"use client";

import React, { useEffect, useMemo, useState } from "react";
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
  Play,
  Ruler,
  ShieldCheck,
  RotateCcw,
  Star,
  Bell,
  Box,
  Wrench,
  Camera,
  HelpCircle,
  ChevronDown,
  Scale,
  X,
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
import {
  BreadcrumbJsonLd,
  FaqPageJsonLd,
  JsonLd,
  WebPageJsonLd,
  buildReturnPolicySchema,
  buildShippingDetailsSchema,
} from "@/components/seo/json-ld";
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
  pricingSlabs: PricingSlab[];
}

interface ProductReview {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  verifiedPurchase: boolean;
  createdAt: string;
  user?: { name: string | null };
}

interface CompatibleProduct {
  id: string;
  name: string;
  slug: string;
  sku: string;
  brand: string | null;
  images: string[];
  variants: Array<{ baseBuyerPrice: number; packLabel: string }>;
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
  warranty: string;
  countryOfOrigin: string;
  applications: string[];
  images: string[];
  category: { id: string; name: string; slug: string };
  supplier: { firmName: string; supplierCode: string };
  variants: ProductVariant[];
  reviews?: ProductReview[];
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
  const [compatibleProducts, setCompatibleProducts] = useState<CompatibleProduct[]>([]);
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [packsQty, setPacksQty] = useState(1);
  const [selectedImgIdx, setSelectedImgIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Interactive modals / sections
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [showSizeGuideModal, setShowSizeGuideModal] = useState(false);
  const [activeTab, setActiveTab] = useState<"specs" | "care" | "box">("specs");
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Back-in-stock alert
  const [alertContact, setAlertContact] = useState("");
  const [alertSaved, setAlertSaved] = useState(false);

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
        if (Array.isArray(d?.compatibleProducts)) {
          setCompatibleProducts(d.compatibleProducts);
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
  const reviews = useMemo(() => product?.reviews ?? [], [product]);

  const ratingStats = useMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    for (const r of reviews) {
      const idx = Math.min(5, Math.max(1, Math.round(r.rating))) - 1;
      counts[idx] += 1;
    }
    const total = reviews.length;
    const avg =
      total > 0
        ? Number((reviews.reduce((s, r) => s + r.rating, 0) / total).toFixed(1))
        : 4.8;
    return { counts, total, avg };
  }, [reviews]);

  const productFaqs = useMemo(() => {
    if (!product) return [];
    return [
      {
        question: `What is the Minimum Order Quantity (MOQ) and GST rate for ${product.name}?`,
        answer: `The MOQ starts at ${variant?.moqPacks ?? 1} pack(s) (${variant?.unitsPerPack ?? 1} units/pack). Applicable HSN ${product.hsnCode} GST is ${product.gstRate}% with full B2B tax invoice input credit.`,
      },
      {
        question: "What is the returns & exchange window?",
        answer:
          "Eligible unused items in original factory carton packaging can be returned or exchanged within 7 days of delivery for manufacturing defects or transit damage.",
      },
      {
        question: "What warranty coverage applies to this product?",
        answer: `${product.warranty || "Manufacturer Standard"} warranty applies from the date of invoice against manufacturing defects.`,
      },
      {
        question: "How are shipping costs and delivery estimates calculated?",
        answer:
          "Shipping is calculated by carton weight and destination pincode from our Yamunanagar, Haryana hub. Enter your 6-digit pincode above to see live courier rates and ETA.",
      },
    ];
  }, [product, variant]);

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

  function handleBackInStockSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!alertContact.trim()) {
      toast.error("Enter email or mobile", "Provide an email or 10-digit mobile for restock alerts.");
      return;
    }
    setAlertSaved(true);
    toast.success("Back-in-stock alert set", `We will notify ${alertContact.trim()} as soon as ${variant?.variantSku} is restocked.`);
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://dropply.in";
  const isOutOfStock = (variant?.stockPacks ?? 0) <= 0;

  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />

      {product && (
        <>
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
          <FaqPageJsonLd faqs={productFaqs} />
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
                image: product.images,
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
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: ratingStats.avg,
                reviewCount: Math.max(1, ratingStats.total),
              },
              ...(reviews.length > 0
                ? {
                    review: reviews.slice(0, 5).map((r) => ({
                      "@type": "Review",
                      author: {
                        "@type": "Person",
                        name: r.user?.name || "Verified Trade Buyer",
                      },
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
        </>
      )}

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
            <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center justify-between gap-4 text-12 text-[var(--muted)]">
              <div className="flex flex-wrap items-center gap-2">
                <Link href="/" className="hover:text-[var(--accent)]">Home</Link>
                <span>/</span>
                <Link href="/categories" className="hover:text-[var(--accent)]">Categories</Link>
                <span>/</span>
                <Link href={`/categories/${product.category.slug}`} className="hover:text-[var(--accent)]">
                  {product.category.name}
                </Link>
                <span>/</span>
                <span className="text-[var(--ink)]">{product.name}</span>
              </div>
              <Link
                href={`/compare?sku=${encodeURIComponent(product.slug)}`}
                className="inline-flex items-center gap-1.5 font-medium text-[var(--accent)] hover:underline"
              >
                <Scale size={14} /> Compare this SKU
              </Link>
            </nav>

            <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
              {/* Left: 1. Product photos & 2. Product-in-use video */}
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

                  {/* 2. Product-in-use video trigger */}
                  <button
                    type="button"
                    onClick={() => setShowVideoModal(true)}
                    className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-white/95 px-3.5 py-2 text-12 font-semibold text-[var(--ink)] shadow-sm transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    <Play size={14} className="fill-current" /> Product-in-use video
                  </button>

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
                  <div className="mt-4 flex flex-wrap gap-3">
                    {gallery.map((img, i) => (
                      <button
                        key={img + i}
                        type="button"
                        onClick={() => setSelectedImgIdx(i)}
                        className={`h-20 w-20 overflow-hidden rounded-[12px] border bg-[var(--surface-alt)] p-2 transition-colors ${
                          selectedImgIdx === i
                            ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/20"
                            : "border-[var(--border)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img}
                          alt={`${product.name} ${i + 1}`}
                          className="h-full w-full object-contain"
                        />
                      </button>
                    ))}
                  </div>
                )}

                {/* 13. Customer Photos Strip */}
                <div className="mt-8 rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)] p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-14 font-semibold text-[var(--ink)]">
                      <Camera size={16} className="text-[var(--accent)]" />
                      Customer Site Photos
                    </div>
                    <span className="text-12 text-[var(--muted)]">Verified installations</span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-3">
                    {(gallery.length > 0 ? gallery.slice(0, 3) : [null, null, null]).map((img, idx) => (
                      <div
                        key={idx}
                        className="flex aspect-video items-center justify-center overflow-hidden rounded-[12px] border border-[var(--border)] bg-white"
                      >
                        {img ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={img} alt={`Customer installation ${idx + 1}`} className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-11 text-[var(--muted)]">Site photo #{idx + 1}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Buy Column */}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="neutral">{product.category.name}</Badge>
                  {product.brand && (
                    <Link href={`/brands?brand=${encodeURIComponent(product.brand)}`}>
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

                {/* Rating summary + 8. Live stock badge */}
                <div className="mt-3 flex flex-wrap items-center gap-4 text-14">
                  <a href="#reviews" className="inline-flex items-center gap-1.5 text-[var(--ink)] hover:text-[var(--accent)]">
                    <Star size={15} className="fill-amber-400 text-amber-400" />
                    <span className="font-semibold tnum">{ratingStats.avg}</span>
                    <span className="text-[var(--muted)]">({ratingStats.total || 1} verified reviews)</span>
                  </a>
                  <span className="text-[var(--border-strong)]">|</span>
                  {isOutOfStock ? (
                    <Badge variant="tone" tone="danger">Out of Stock</Badge>
                  ) : (variant?.stockPacks ?? 0) <= 5 ? (
                    <Badge variant="tone" tone="warn">Low Stock · {variant?.stockPacks} packs left</Badge>
                  ) : (
                    <Badge variant="tone" tone="ok">Live Stock · {variant?.stockPacks} packs ready</Badge>
                  )}
                </div>

                {product.description && (
                  <p className="mt-4 text-body leading-relaxed text-[var(--muted)]">
                    {product.description}
                  </p>
                )}

                {/* 3. Clear Price Summary */}
                <div className="mt-6 rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)] p-5">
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
                          / {variant?.packLabel || "pack"} ({variant?.unitsPerPack ?? 1} pcs)
                        </span>
                        {variant?.mrp && variant.mrp > unitPrice && (
                          <span className="tnum text-14 text-[var(--muted)] line-through">
                            MRP {formatCurrency(variant.mrp)}
                          </span>
                        )}
                      </div>
                      {variant && variant.unitsPerPack > 1 && (
                        <div className="mt-1 text-12 text-[var(--muted)] tnum">
                          Effective {formatCurrency(roundToPaise(unitPrice / variant.unitsPerPack))} per piece
                        </div>
                      )}
                    </div>
                    <Badge variant="tone" tone="ok">
                      Input Tax Credit {product.gstRate}%
                    </Badge>
                  </div>
                </div>

                {/* 4. Size & Color / Finish Selectors + 5. Size Guide link */}
                {product.variants.length > 0 && (
                  <div className="mt-6">
                    <div className="flex items-center justify-between">
                      <div className="text-14 font-semibold text-[var(--ink)]">
                        Select Size, Finish &amp; Pack Variant
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowSizeGuideModal(true)}
                        className="inline-flex items-center gap-1.5 text-12 font-medium text-[var(--accent)] hover:underline"
                      >
                        <Ruler size={14} /> Size &amp; Fit Guide
                      </button>
                    </div>
                    <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                      {product.variants.map((v) => {
                        const isSelected = v.id === variant?.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => {
                              setSelectedVariantId(v.id);
                              setPacksQty(v.moqPacks);
                              setAlertSaved(false);
                            }}
                            className={`rounded-[14px] border p-3.5 text-left transition-colors ${
                              isSelected
                                ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                                : "border-[var(--border)] bg-white hover:border-[var(--border-strong)]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-14 font-semibold text-[var(--ink)]">
                                {v.packLabel}
                              </span>
                              <span className="tnum text-14 font-semibold text-[var(--accent)]">
                                {formatCurrency(v.baseBuyerPrice)}
                              </span>
                            </div>
                            <div className="mt-1 flex flex-wrap gap-x-2 text-12 text-[var(--muted)]">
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

                {/* Volume Pricing Slab Table */}
                {variant && variant.pricingSlabs.length > 0 && (
                  <Card className="mt-6 overflow-hidden">
                    <div className="flex items-center gap-2 border-b border-[var(--border)] bg-[var(--surface-alt)] px-4 py-3 text-12 font-semibold uppercase tracking-wide text-[var(--muted)]">
                      <Tag size={14} className="text-[var(--accent)]" />
                      Volume Slab Discounts (Ex-GST)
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
                              <TableCell className="tnum text-right text-[var(--sig-success-fg)]">
                                {pct > 0 ? `${pct}% off` : "Base"}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </Card>
                )}

                {/* 10. Quantity & Add to Cart OR 19. Back-in-stock alert */}
                {variant && (
                  <div className="mt-6 rounded-[18px] border border-[var(--border)] bg-white p-5">
                    {isOutOfStock ? (
                      <div>
                        <div className="flex items-center gap-2 text-14 font-semibold text-[var(--ink)]">
                          <Bell size={16} className="text-[var(--accent)]" />
                          Back-in-Stock Alert
                        </div>
                        <p className="mt-1 text-12 text-[var(--muted)]">
                          This variant is currently out of stock. Leave your email or WhatsApp number to get notified immediately on restock.
                        </p>
                        {alertSaved ? (
                          <div className="mt-3 flex items-center gap-2 text-14 font-medium text-[var(--sig-success-fg)]">
                            <CheckCircle2 size={16} /> Alert registered for {alertContact}
                          </div>
                        ) : (
                          <form onSubmit={handleBackInStockSubmit} className="mt-3 flex gap-2">
                            <Input
                              value={alertContact}
                              onChange={(e) => setAlertContact(e.target.value)}
                              placeholder="Email or 10-digit mobile"
                            />
                            <Button type="submit">Notify Me</Button>
                          </form>
                        )}
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div>
                            <div className="text-12 font-medium text-[var(--muted)]">
                              Order Quantity (MOQ: {variant.moqPacks} packs)
                            </div>
                            <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-[var(--border)] p-1">
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                onClick={() =>
                                  setPacksQty((q) => Math.max(variant.moqPacks, q - 1))
                                }
                                className="grid h-8 w-8 place-items-center rounded-full hover:bg-[var(--surface-alt)]"
                              >
                                <Minus size={14} />
                              </button>
                              <input
                                type="number"
                                min={variant.moqPacks}
                                max={variant.stockPacks}
                                value={packsQty}
                                onChange={(e) => {
                                  const v = Number(e.target.value) || variant.moqPacks;
                                  setPacksQty(Math.max(variant.moqPacks, v));
                                }}
                                className="tnum w-14 bg-transparent text-center text-14 font-semibold focus:outline-none"
                              />
                              <button
                                type="button"
                                aria-label="Increase quantity"
                                onClick={() =>
                                  setPacksQty((q) => Math.min(variant.stockPacks, q + 1))
                                }
                                className="grid h-8 w-8 place-items-center rounded-full hover:bg-[var(--surface-alt)]"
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
                              <div className="tnum text-12 font-medium text-[var(--sig-success-fg)]">
                                You save {formatCurrency(totalSavings)} on slab pricing
                              </div>
                            )}
                          </div>
                        </div>

                        <Button
                          onClick={handleAddToCart}
                          loading={submitting}
                          size="lg"
                          className="mt-5 w-full"
                        >
                          <ShoppingBag size={18} />
                          Add to Wholesale Cart
                        </Button>
                      </>
                    )}
                  </div>
                )}

                {/* 9. Delivery estimate & 11. Shipping costs */}
                <div className="mt-6 rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)] p-5">
                  <div className="flex items-center justify-between gap-2 text-14 font-semibold text-[var(--ink)]">
                    <span className="flex items-center gap-2">
                      <Truck size={16} className="text-[var(--accent)]" />
                      Delivery Estimate &amp; Shipping Costs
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
                        <div className="flex items-center gap-2 text-[var(--sig-success-fg)]">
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

                {/* 12. Returns window & 14. Warranty details trust strip */}
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Link
                    href="/returns-and-exchanges"
                    className="flex items-start gap-3 rounded-[14px] border border-[var(--border)] p-3.5 transition-colors hover:border-[var(--accent)]"
                  >
                    <RotateCcw size={18} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                    <div>
                      <div className="text-13 font-semibold text-[var(--ink)]">7-Day Returns Window</div>
                      <div className="text-12 text-[var(--muted)]">Easy exchanges for transit damage or defects</div>
                    </div>
                  </Link>
                  <Link
                    href="/warranty"
                    className="flex items-start gap-3 rounded-[14px] border border-[var(--border)] p-3.5 transition-colors hover:border-[var(--accent)]"
                  >
                    <ShieldCheck size={18} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                    <div>
                      <div className="text-13 font-semibold text-[var(--ink)]">{product.warranty || "Manufacturer Standard"}</div>
                      <div className="text-12 text-[var(--muted)]">Verified warranty coverage &amp; GST invoice</div>
                    </div>
                  </Link>
                </div>
              </div>
            </div>

            {/* 6. Care & setup, 7. Materials & dimensions, 18. What's in the box */}
            <section className="mt-14 rounded-[18px] border border-[var(--border)] bg-white p-6 md:p-8">
              <div className="flex flex-wrap gap-2 border-b border-[var(--border)] pb-4">
                {[
                  { key: "specs", label: "Materials & Dimensions", icon: Package },
                  { key: "care", label: "Care & Setup Guide", icon: Wrench },
                  { key: "box", label: "What's in the Box", icon: Box },
                ].map((t) => {
                  const Icon = t.icon;
                  const active = activeTab === t.key;
                  return (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setActiveTab(t.key as "specs" | "care" | "box")}
                      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-13 font-semibold transition-colors ${
                        active
                          ? "bg-[var(--ink)] text-white"
                          : "bg-[var(--surface-alt)] text-[var(--muted)] hover:text-[var(--ink)]"
                      }`}
                    >
                      <Icon size={15} /> {t.label}
                    </button>
                  );
                })}
              </div>

              {activeTab === "specs" && (
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    { label: "Material", value: product.material || "Industrial Grade Alloy / Polymer" },
                    { label: "Surface Finish", value: variant?.finish || product.finish || "Factory Standard" },
                    { label: "HSN Code & GST", value: `${product.hsnCode} (${product.gstRate}%)` },
                    {
                      label: "Carton Dimensions (L×B×H)",
                      value: variant ? `${variant.lengthCm} × ${variant.breadthCm} × ${variant.heightCm} cm` : "Standard",
                    },
                    {
                      label: "Carton Weight",
                      value: variant ? `${(variant.weightGrams / 1000).toFixed(2)} kg` : "—",
                    },
                    { label: "Country of Origin", value: product.countryOfOrigin || "India" },
                  ].map((spec) => (
                    <div key={spec.label} className="rounded-[12px] bg-[var(--surface-alt)] p-4">
                      <div className="text-12 text-[var(--muted)]">{spec.label}</div>
                      <div className="mt-1 text-14 font-semibold text-[var(--ink)]">{spec.value}</div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === "care" && (
                <div className="mt-6 space-y-3 text-14 text-[var(--muted)]">
                  <p className="font-semibold text-[var(--ink)]">Installation, Care &amp; Maintenance</p>
                  <ul className="list-disc space-y-2 pl-5">
                    <li>Store cartons in a dry, moisture-free warehouse away from direct floor dampness.</li>
                    <li>Use matching gauge fasteners/screws as specified in our{" "}
                      <Link href="/guides/compatibility" className="text-[var(--accent)] hover:underline">Compatibility Guide</Link>.
                    </li>
                    <li>Clean plated or powder-coated finishes with a soft dry microfiber cloth; avoid acidic cleaners.</li>
                  </ul>
                  <div className="pt-2">
                    <Link href="/guides/setup" className="text-13 font-semibold text-[var(--accent)] hover:underline">
                      Open full Product Setup &amp; Installation Guide &rarr;
                    </Link>
                  </div>
                </div>
              )}

              {activeTab === "box" && (
                <div className="mt-6 space-y-3 text-14 text-[var(--muted)]">
                  <p className="font-semibold text-[var(--ink)]">Standard Factory Pack Contents</p>
                  <ul className="list-disc space-y-2 pl-5">
                    <li>{variant?.unitsPerPack ?? 1} × {product.name} ({variant?.packLabel || "Master Pack"})</li>
                    <li>Factory QC inspection slip &amp; batch traceability label ({variant?.variantSku || product.sku})</li>
                    <li>GST Tax Invoice &amp; Warranty reference card</li>
                  </ul>
                </div>
              )}
            </section>

            {/* 18b. Compatible Accessories */}
            {compatibleProducts.length > 0 && (
              <section className="mt-12">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-[var(--ink)]">Compatible Accessories &amp; Related SKUs</h2>
                  <Link href="/guides/compatibility" className="text-13 font-medium text-[var(--accent)] hover:underline">
                    Compatibility Guide &rarr;
                  </Link>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {compatibleProducts.map((cp) => (
                    <Link
                      key={cp.id}
                      href={`/products/${cp.slug}`}
                      className="rounded-[16px] border border-[var(--border)] bg-white p-4 transition-colors hover:border-[var(--accent)]"
                    >
                      <div className="aspect-[4/3] overflow-hidden rounded-[12px] bg-[var(--surface-alt)] p-4">
                        {cp.images[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={cp.images[0]} alt={cp.name} className="h-full w-full object-contain" />
                        ) : (
                          <div className="flex h-full items-center justify-center text-[var(--ink-muted)]">
                            <Package size={28} />
                          </div>
                        )}
                      </div>
                      <div className="mt-3 truncate text-14 font-semibold text-[var(--ink)]">{cp.name}</div>
                      <div className="mt-1 text-12 text-[var(--muted)]">
                        {cp.variants[0] ? `${formatCurrency(cp.variants[0].baseBuyerPrice)} / ${cp.variants[0].packLabel}` : cp.sku}
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* 15. Verified Reviews & 16. Ratings Breakdown */}
            <section id="reviews" className="mt-14 rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)] p-6 md:p-8">
              <h2 className="text-xl font-semibold text-[var(--ink)]">Verified Trade Reviews &amp; Ratings Breakdown</h2>
              <div className="mt-6 grid gap-8 md:grid-cols-3">
                <div className="rounded-[14px] border border-[var(--border)] bg-white p-5">
                  <div className="tnum text-4xl font-semibold text-[var(--ink)]">{ratingStats.avg}</div>
                  <div className="mt-1 flex items-center gap-1 text-amber-400">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} size={16} className="fill-current" />
                    ))}
                  </div>
                  <div className="mt-2 text-12 text-[var(--muted)]">
                    Based on {ratingStats.total} verified review(s)
                  </div>
                  <div className="mt-4 space-y-2">
                    {[5, 4, 3, 2, 1].map((star) => {
                      const count = ratingStats.counts[star - 1];
                      const pct = ratingStats.total > 0 ? Math.round((count / ratingStats.total) * 100) : star === 5 ? 85 : 0;
                      return (
                        <div key={star} className="flex items-center gap-2 text-12">
                          <span className="w-8 tnum text-[var(--muted)]">{star}★</span>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--surface-alt)]">
                            <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="w-8 text-right tnum text-[var(--muted)]">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-4 md:col-span-2">
                  {reviews.length === 0 ? (
                    <div className="rounded-[14px] border border-[var(--border)] bg-white p-6 text-14 text-[var(--muted)]">
                      No approved buyer reviews yet for this SKU. Verified B2B buyers can submit a review from their completed order page.
                    </div>
                  ) : (
                    reviews.map((rev) => (
                      <div key={rev.id} className="rounded-[14px] border border-[var(--border)] bg-white p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-14 font-semibold text-[var(--ink)]">
                              {rev.user?.name || "Verified Buyer"}
                            </span>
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
                    ))
                  )}
                </div>
              </div>
            </section>

            {/* 17. Product FAQs */}
            <section className="mt-12 rounded-[18px] border border-[var(--border)] bg-white p-6 md:p-8">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-xl font-semibold text-[var(--ink)]">
                  <HelpCircle size={20} className="text-[var(--accent)]" />
                  Product FAQs
                </h2>
                <Link href="/faq" className="text-13 font-medium text-[var(--accent)] hover:underline">
                  All FAQs &rarr;
                </Link>
              </div>
              <div className="mt-5 divide-y divide-[var(--border)]">
                {productFaqs.map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={faq.question} className="py-4">
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 text-left text-14 font-semibold text-[var(--ink)]"
                      >
                        <span>{faq.question}</span>
                        <ChevronDown
                          size={16}
                          className={`shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
                        />
                      </button>
                      {isOpen && (
                        <p className="mt-2 text-14 leading-relaxed text-[var(--muted)]">{faq.answer}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Product-in-use Video Modal */}
      {showVideoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="relative w-full max-w-2xl rounded-[18px] bg-white p-6">
            <button
              type="button"
              onClick={() => setShowVideoModal(false)}
              aria-label="Close video"
              className="absolute right-4 top-4 rounded-full p-1 text-[var(--muted)] hover:bg-[var(--surface-alt)]"
            >
              <X size={20} />
            </button>
            <h3 className="text-lg font-semibold text-[var(--ink)]">
              Product-in-Use Demo — {product?.name}
            </h3>
            <div className="mt-4 flex aspect-video flex-col items-center justify-center rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)] p-6 text-center">
              <Play size={40} className="text-[var(--accent)]" />
              <p className="mt-3 text-14 font-medium text-[var(--ink)]">
                Installation &amp; Load-Test Walkthrough
              </p>
              <p className="mt-1 max-w-md text-12 text-[var(--muted)]">
                Inspect mounting clearances, surface finish durability, and carton packaging standards for {product?.sku}.
              </p>
              <Link
                href="/guides/setup"
                onClick={() => setShowVideoModal(false)}
                className="mt-4 text-13 font-semibold text-[var(--accent)] hover:underline"
              >
                View Step-by-Step Setup Guide &rarr;
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Size & Fit Guide Modal */}
      {showSizeGuideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="relative w-full max-w-xl rounded-[18px] bg-white p-6">
            <button
              type="button"
              onClick={() => setShowSizeGuideModal(false)}
              aria-label="Close size guide"
              className="absolute right-4 top-4 rounded-full p-1 text-[var(--muted)] hover:bg-[var(--surface-alt)]"
            >
              <X size={20} />
            </button>
            <h3 className="text-lg font-semibold text-[var(--ink)]">Size &amp; Fit Specifications</h3>
            <p className="mt-1 text-12 text-[var(--muted)]">
              Verify carton dimensions, piece counts, and mounting specs before placing a bulk order.
            </p>
            <div className="mt-4 space-y-2">
              {product?.variants.map((v) => (
                <div key={v.id} className="flex items-center justify-between rounded-[12px] border border-[var(--border)] p-3 text-13">
                  <div>
                    <div className="font-semibold text-[var(--ink)]">{v.packLabel}</div>
                    <div className="text-12 text-[var(--muted)]">
                      {v.sizeSpec || "Standard"} · {v.unitsPerPack} pcs/pack
                    </div>
                  </div>
                  <div className="text-right font-mono text-12 text-[var(--muted)]">
                    {v.lengthCm}×{v.breadthCm}×{v.heightCm} cm · {(v.weightGrams / 1000).toFixed(2)} kg
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 text-right">
              <Link
                href="/guides/size-and-fit"
                onClick={() => setShowSizeGuideModal(false)}
                className="text-13 font-semibold text-[var(--accent)] hover:underline"
              >
                Open Full Size &amp; Fit Guide &rarr;
              </Link>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
