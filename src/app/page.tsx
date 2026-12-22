import Link from "next/link";
import {
  ArrowRight,
  Bolt,
  Droplets,
  Gauge,
  Grid,
  Wrench,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { StoreProductCard } from "@/components/store/product-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  AvatarFanOut,
  BeforeAfterHero,
  ExplodedViewShowcase,
  MagneticElement,
  RevealSection,
  SplitFlapHeadline,
  SpotlightReveal,
  TextDecode,
  TiltCard,
} from "@/components/motion/creative-effects";
import {
  BackToTopButton,
  BentoTrustSection,
  HomepageFaqAccordion,
  PriceSheetNewsletter,
  ScrollProgressBar,
  VerifiedReviewsSection,
} from "@/components/home/homepage-enhancements";

export const dynamic = "force-dynamic";

const CATEGORY_TILES = [
  {
    hsn: "8302",
    slug: "architectural-furniture-hardware",
    title: "Hardware",
    tagline: "SS304 hinges, telescopic channels, handles, tower bolts & closers.",
    icon: Wrench,
  },
  {
    hsn: "4412",
    slug: "plywood-laminate-boards",
    title: "Plywood & Furniture Fittings",
    tagline: "BWP marine plywood, blockboards, flush doors & laminates.",
    icon: Grid,
  },
  {
    hsn: "3922",
    slug: "plastic-pvc-sanitaryware",
    title: "Sanitaryware",
    tagline: "PVC cisterns, seat covers, PTMT fixtures & bathroom cabinets.",
    icon: Droplets,
  },
  {
    hsn: "7318",
    slug: "screws-bolts-fasteners",
    title: "Screws & Fasteners",
    tagline: "Drywall screws, chipboard screws, anchor bolts & washers.",
    icon: Bolt,
  },
  {
    hsn: "8481",
    slug: "taps-valves-plumbing-fittings",
    title: "Taps & Valves",
    tagline: "Brass bib cocks, angle valves, CPVC ball valves & mixers.",
    icon: Gauge,
  },
];

export default async function HomePage() {
  const [categories, featuredProducts, productCount, rawReviews] = await Promise.all([
    prisma.category
      .findMany({
        where: { isActive: true },
        select: {
          slug: true,
          hsnDefault: true,
          _count: { select: { products: true } },
        },
      })
      .catch(() => []),
    prisma.product
      .findMany({
        where: { isActive: true },
        take: 8,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          sku: true,
          name: true,
          slug: true,
          brand: true,
          hsnCode: true,
          gstRate: true,
          material: true,
          finish: true,
          images: true,
          category: { select: { name: true, slug: true } },
          supplier: { select: { firmName: true, supplierCode: true } },
          variants: {
            where: { isActive: true },
            orderBy: { baseBuyerPrice: "asc" },
            select: {
              id: true,
              variantSku: true,
              packLabel: true,
              sizeSpec: true,
              moqPacks: true,
              baseBuyerPrice: true,
              stockPacks: true,
              pricingSlabs: {
                orderBy: { minPacks: "asc" },
                select: {
                  id: true,
                  minPacks: true,
                  maxPacks: true,
                  buyerUnitPrice: true,
                },
              },
            },
          },
        },
      })
      .catch(() => []),
    prisma.product.count({ where: { isActive: true } }).catch(() => 0),
    prisma.review
      .findMany({
        where: { isApproved: true },
        orderBy: { createdAt: "desc" },
        take: 3,
        select: {
          id: true,
          rating: true,
          title: true,
          body: true,
          verifiedPurchase: true,
          user: { select: { name: true } },
          product: { select: { name: true, slug: true } },
        },
      })
      .catch(() => []),
  ]);

  const approvedReviews = rawReviews.map((r) => ({
    id: r.id,
    rating: r.rating,
    title: r.title,
    body: r.body,
    verifiedPurchase: r.verifiedPurchase,
    userName: r.user?.name || "Verified Trade Buyer",
    productName: r.product.name,
    productSlug: r.product.slug,
  }));

  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface)] text-[var(--ink)]">
      <ScrollProgressBar />
      <Navbar />

      <main id="main" className="flex-1">
        {/* 1. Cinematic Split Hero with Spotlight, Split-Flap, Magnetic CTAs & Exploded Stack */}
        <SpotlightReveal className="w-full border-b border-[var(--border-soft)] bg-[var(--surface)] py-14 px-4 md:py-20 md:px-6 lg:px-8">
          <div className="mx-auto grid max-w-page items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <AvatarFanOut />
              <p className="mt-5 font-mono text-12 font-semibold uppercase tracking-eyebrow text-[var(--accent)]">
                <TextDecode text="DROPPLY ENTERPRISES · YAMUNA NAGAR, HARYANA" />
              </p>
              <h1 className="mt-4 text-[clamp(34px,5.5vw,56px)] font-semibold leading-[1.06] tracking-hero-tight text-[var(--ink)]">
                Wholesale{" "}
                <SplitFlapHeadline words={["Hardware", "Plywood", "Sanitaryware", "Fasteners"]} />{" "}
                built for scale.
              </h1>
              <p className="mt-5 max-w-[48ch] text-[clamp(17px,2vw,20px)] font-normal leading-[1.45] text-[var(--muted)]">
                Factory-direct architectural hardware, plywood &amp; furniture fittings, and
                sanitaryware. Box-packed pricing, live slab tiers, and pan-India dispatch.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <MagneticElement>
                  <Button asChild variant="primary" size="lg">
                    <Link href="/products" className="group">
                      Explore Catalog
                      <ArrowRight
                        size={16}
                        className="transition-transform duration-200 group-hover:translate-x-1"
                      />
                    </Link>
                  </Button>
                </MagneticElement>
                <MagneticElement>
                  <Button asChild variant="secondary" size="lg">
                    <Link href="/contact">Bulk Enquiry</Link>
                  </Button>
                </MagneticElement>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-13 text-[var(--muted)]">
                <Link href="/shop-by-use" className="hover:text-[var(--accent)] hover:underline">
                  Shop by Use
                </Link>
                <Link href="/bundles" className="hover:text-[var(--accent)] hover:underline">
                  Project Bundles
                </Link>
                <Link href="/compare" className="hover:text-[var(--accent)] hover:underline">
                  Compare SKUs
                </Link>
                <Link href="/guides/buying" className="hover:text-[var(--accent)] hover:underline">
                  Buying Guides
                </Link>
                <Link href="/stores" className="hover:text-[var(--accent)] hover:underline">
                  Hub Locator
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <ExplodedViewShowcase />
            </div>
          </div>
        </SpotlightReveal>

        {/* 2. Product Categories */}
        <section className="w-full bg-[var(--surface-alt)] py-section px-4 md:px-6 lg:px-8">
          <div className="mx-auto max-w-page">
            <RevealSection className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-[clamp(28px,4vw,40px)] font-semibold leading-[1.1] tracking-tight text-[var(--ink)]">
                  Shop by category.
                </h2>
                <p className="mt-2 text-17 text-[var(--muted)]">
                  Direct HSN-organized wholesale lots ready for B2B billing.
                </p>
              </div>
              <Link
                href="/categories"
                className="text-14 font-semibold text-[var(--accent)] hover:underline"
              >
                All categories &rsaquo;
              </Link>
            </RevealSection>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {CATEGORY_TILES.map((tile, idx) => {
                const Icon = tile.icon;
                const match = categories.find(
                  (c) => c.slug === tile.slug || c.hsnDefault === tile.hsn
                );
                const count = match?._count?.products ?? 0;

                return (
                  <RevealSection key={tile.hsn} delay={idx * 0.05}>
                    <Link href={`/categories/${tile.slug}`} className="group block h-full">
                      <TiltCard className="h-full">
                        <Card
                          interactive
                          pad="md"
                          className="flex h-full flex-col justify-between bg-[var(--surface)] transition-colors duration-200 group-hover:border-[var(--accent)]/60"
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-12 text-[var(--muted)]">
                                HSN {tile.hsn}
                              </span>
                              <span className="grid h-9 w-9 place-items-center rounded-full border border-[var(--border-soft)] bg-[var(--surface-alt)] text-[var(--ink)] transition-colors group-hover:border-[var(--accent)] group-hover:text-[var(--accent)]">
                                <Icon size={17} strokeWidth={1.6} aria-hidden="true" />
                              </span>
                            </div>

                            <h3 className="mt-5 text-17 font-semibold leading-[1.24] tracking-body-tight text-[var(--ink)] group-hover:text-[var(--accent)]">
                              {tile.title}
                            </h3>
                            <p className="mt-2 text-14 leading-[1.43] text-[var(--muted)]">
                              {tile.tagline}
                            </p>
                          </div>

                          <div className="mt-6 flex items-center justify-between border-t border-[var(--border-soft)] pt-3 text-12">
                            <span className="font-semibold tnum text-[var(--ink)]">
                              {count} {count === 1 ? "SKU" : "SKUs"}
                            </span>
                            <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent)]">
                              Explore
                              <ArrowRight
                                size={12}
                                className="transition-transform duration-200 group-hover:translate-x-1"
                              />
                            </span>
                          </div>
                        </Card>
                      </TiltCard>
                    </Link>
                  </RevealSection>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. Featured Wholesale Lots */}
        <section className="w-full bg-[var(--surface)] py-section px-4 md:px-6 lg:px-8">
          <div className="mx-auto max-w-page">
            <RevealSection className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-[clamp(28px,4vw,40px)] font-semibold leading-[1.1] tracking-tight text-[var(--ink)]">
                  Featured wholesale lots.
                </h2>
                <p className="mt-2 text-17 text-[var(--muted)]">
                  Live factory-direct SKUs with MOQ, quick-view, and box slab tiers.
                </p>
              </div>
              <Link
                href="/products"
                className="text-14 font-semibold text-[var(--accent)] hover:underline"
              >
                View full catalog &rsaquo;
              </Link>
            </RevealSection>

            {featuredProducts.length > 0 ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {featuredProducts.map((product, idx) => (
                  <RevealSection key={product.id} delay={(idx % 4) * 0.05}>
                    <StoreProductCard product={product} />
                  </RevealSection>
                ))}
              </div>
            ) : (
              <Card surface="alt" pad="lg" className="text-center">
                <h3 className="text-21 font-semibold text-[var(--ink)]">
                  Wholesale catalog is populating
                </h3>
                <p className="mx-auto mt-2 max-w-[46ch] text-14 text-[var(--muted)]">
                  Register as a B2B buyer for early price sheets or submit a bulk enquiry
                  directly to our Yamuna Nagar trade desk.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Button asChild variant="primary">
                    <Link href="/register/buyer">Register as Buyer</Link>
                  </Button>
                  <Button asChild variant="secondary">
                    <Link href="/contact">Send Bulk Enquiry</Link>
                  </Button>
                </div>
              </Card>
            )}
          </div>
        </section>

        {/* 4. Bento Trust & Live Odometer Stats */}
        <BentoTrustSection
          categoryCount={categories.length || 5}
          productCount={productCount}
        />

        {/* 5. Storytelling: Before / After Workflow Comparison */}
        <section className="w-full bg-[var(--surface)] py-16 px-4 md:px-6 lg:px-8">
          <RevealSection className="mx-auto max-w-page">
            <div className="mb-8 max-w-2xl">
              <p className="font-mono text-12 font-semibold uppercase tracking-widest text-[var(--accent)]">
                Procurement Upgrade
              </p>
              <h2 className="mt-2 text-[clamp(26px,4vw,36px)] font-semibold tracking-tight text-[var(--ink)]">
                From fragmented mandi sourcing to predictable B2B fulfillment.
              </h2>
            </div>
            <BeforeAfterHero
              beforeTitle="Fragmented Mandi Sourcing"
              beforePoints={[
                "Opaque dealer markups and manual phone quotes",
                "Delayed GST billing and mismatched HSN codes",
                "Unpredictable local transport and no AWB tracking",
              ]}
              afterTitle="Dropply Factory-Direct B2B"
              afterPoints={[
                "Transparent carton MOQ & live volume slab discounts",
                "Instant GST Tax Invoice (CGST/SGST & IGST) for ITC",
                "Yamunanagar dispatch within 1–2 business days via Shiprocket",
              ]}
            />
          </RevealSection>
        </section>

        {/* 6. Real Verified Reviews */}
        <VerifiedReviewsSection reviews={approvedReviews} />

        {/* 7. Interactive FAQ Accordion */}
        <HomepageFaqAccordion />

        {/* 8. Trade Price Sheets Newsletter */}
        <PriceSheetNewsletter />

        {/* 9. Dark Tile Bulk Enquiry CTA */}
        <section className="surface-invert w-full bg-[var(--surface-tile-1)] py-section px-4 text-center text-white md:px-6 lg:px-8">
          <RevealSection className="mx-auto max-w-narrow">
            <p className="font-mono text-12 font-semibold uppercase tracking-eyebrow text-[var(--accent-on-dark)]">
              Direct Trade Desk
            </p>
            <h2 className="mt-3 text-[clamp(28px,4.5vw,40px)] font-semibold leading-[1.1] tracking-tight text-white">
              Need container or bulk project pricing?
            </h2>
            <p className="mx-auto mt-4 max-w-[46ch] text-17 leading-[1.47] text-[var(--ink-on-dark-muted)]">
              Request custom slab quotes for hardware counters, builders, and regional
              distributors. Dispatched from Yamuna Nagar with full GST compliance.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <MagneticElement>
                <Button asChild variant="primary" size="lg">
                  <Link href="/contact">Request Bulk Quote</Link>
                </Button>
              </MagneticElement>
              <Link
                href="/become-buyer"
                className="text-17 text-[var(--accent-on-dark)] hover:underline"
              >
                Register your firm &rsaquo;
              </Link>
            </div>
          </RevealSection>
        </section>
      </main>

      <Footer />
      <BackToTopButton />

      {/* Sticky Mobile Conversion Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t border-[var(--border)] bg-[var(--surface)]/95 px-4 py-2.5 backdrop-blur-md md:hidden print:hidden">
        <Button asChild variant="primary" size="sm" className="flex-1">
          <Link href="/products">Browse Catalog</Link>
        </Button>
        <Button asChild variant="secondary" size="sm" className="flex-1">
          <Link href="/contact">Bulk Quote</Link>
        </Button>
      </div>
    </div>
  );
}
