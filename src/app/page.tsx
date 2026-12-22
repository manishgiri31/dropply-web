import Link from "next/link";
import {
  Wrench,
  Bolt,
  Grid,
  Droplets,
  Gauge,
  Truck,
  FileCheck2,
  Layers,
  ShieldCheck,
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
  SplitFlapHeadline,
  SpotlightReveal,
  TiltCard,
} from "@/components/motion/creative-effects";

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

const TRUST_STRIP = [
  {
    icon: Truck,
    title: "Shiprocket Pan-India",
    desc: "Direct warehouse dispatch from Yamuna Nagar (135001) with live AWB tracking.",
  },
  {
    icon: Layers,
    title: "Volume Slab Pricing",
    desc: "Automatic tiered discounts per box across MOQ, mid-lot, and master carton slabs.",
  },
  {
    icon: FileCheck2,
    title: "GST Tax Invoicing",
    desc: "Instant CGST/SGST (Haryana 06) and IGST billing ready for input tax credit.",
  },
  {
    icon: ShieldCheck,
    title: "Verified Manual UPI",
    desc: "Zero gateway surcharges with direct UPI settlement and UTR verification.",
  },
];

export default async function HomePage() {
  const [categories, featuredProducts] = await Promise.all([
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
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />

      <main id="main" className="flex-1">
        {/* 1. Light Hero Tile with Spotlight Reveal, Split-Flap & Magnetic CTAs */}
        <SpotlightReveal className="w-full bg-[var(--surface)] py-section px-4 md:px-6 lg:px-8">
          <div className="mx-auto max-w-narrow text-center">
            <div className="flex justify-center">
              <AvatarFanOut />
            </div>
            <p className="mt-5 font-mono text-12 font-semibold uppercase tracking-eyebrow text-[var(--accent)]">
              Dropply Enterprises · Yamuna Nagar, Haryana
            </p>
            <h1 className="mt-4 text-[clamp(34px,6vw,56px)] font-semibold leading-[1.07] tracking-hero-tight text-[var(--ink)]">
              Wholesale{" "}
              <SplitFlapHeadline words={["Hardware", "Plywood", "Sanitaryware", "Fasteners"]} />{" "}
              built for scale.
            </h1>
            <p className="mx-auto mt-5 max-w-[48ch] text-[clamp(17px,2.2vw,21px)] font-normal leading-[1.44] text-[var(--muted)]">
              Factory-direct architectural hardware, plywood &amp; furniture fittings, and
              sanitaryware. Box-packed pricing, live slab tiers, and pan-India dispatch.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <MagneticElement>
                <Button asChild variant="primary" size="lg">
                  <Link href="/products">Explore Catalog</Link>
                </Button>
              </MagneticElement>
              <MagneticElement>
                <Button asChild variant="secondary" size="lg">
                  <Link href="/contact">Bulk Enquiry</Link>
                </Button>
              </MagneticElement>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-13 text-[var(--muted)]">
              <Link href="/shop-by-use" className="hover:text-[var(--accent)] hover:underline">Shop by Use</Link>
              <Link href="/bundles" className="hover:text-[var(--accent)] hover:underline">Project Bundles</Link>
              <Link href="/compare" className="hover:text-[var(--accent)] hover:underline">Compare SKUs</Link>
              <Link href="/guides/buying" className="hover:text-[var(--accent)] hover:underline">Buying Guides</Link>
            </div>
          </div>
        </SpotlightReveal>

        {/* 2. Parchment Category Tiles (#f5f5f7 alternating band) */}
        <section className="w-full bg-[var(--surface-alt)] py-section px-4 md:px-6 lg:px-8">
          <div className="mx-auto max-w-page">
            <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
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
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {CATEGORY_TILES.map((tile) => {
                const Icon = tile.icon;
                const match = categories.find(
                  (c) => c.slug === tile.slug || c.hsnDefault === tile.hsn
                );
                const count = match?._count?.products ?? 0;

                return (
                  <Link key={tile.hsn} href={`/categories/${tile.slug}`} className="group block">
                    <TiltCard className="h-full">
                      <Card
                        interactive
                        pad="md"
                        className="flex h-full flex-col justify-between bg-[var(--surface)]"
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
                        <span className="font-semibold text-[var(--accent)]">
                          Explore &rsaquo;
                        </span>
                      </div>
                      </Card>
                    </TiltCard>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. Featured Wholesale Lots (pure white tile) */}
        <section className="w-full bg-white py-section px-4 md:px-6 lg:px-8">
          <div className="mx-auto max-w-page">
            <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-[clamp(28px,4vw,40px)] font-semibold leading-[1.1] tracking-tight text-[var(--ink)]">
                  Featured wholesale lots.
                </h2>
                <p className="mt-2 text-17 text-[var(--muted)]">
                  Live factory-direct SKUs with MOQ and box slab tiers.
                </p>
              </div>
              <Link
                href="/products"
                className="text-14 font-semibold text-[var(--accent)] hover:underline"
              >
                View full catalog &rsaquo;
              </Link>
            </div>

            {featuredProducts.length > 0 ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {featuredProducts.map((product) => (
                  <StoreProductCard key={product.id} product={product} />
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

        {/* 3b. Interactive Workflow Comparison & Exploded Architecture */}
        <section className="w-full bg-[var(--surface)] py-14 px-4 md:px-6 lg:px-8">
          <div className="mx-auto grid max-w-page gap-6 lg:grid-cols-2">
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
            <ExplodedViewShowcase />
          </div>
        </section>

        {/* 4. Trust & Logistics Strip (#f5f5f7 parchment tile) */}
        <section className="w-full border-y border-[var(--border-soft)] bg-[var(--surface-alt)] py-16 px-4 md:px-6 lg:px-8">
          <div className="mx-auto max-w-page">
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {TRUST_STRIP.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex flex-col">
                    <Icon
                      size={22}
                      strokeWidth={1.6}
                      className="text-[var(--ink)]"
                      aria-hidden="true"
                    />
                    <h3 className="mt-3 text-17 font-semibold text-[var(--ink)]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-14 leading-[1.43] text-[var(--muted)]">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. Dark Tile Bulk Enquiry CTA (DESIGN.md #272729 surface + #2997ff Sky Link Blue) */}
        <section className="surface-invert w-full bg-[var(--surface-tile-1)] py-section px-4 text-center text-white md:px-6 lg:px-8">
          <div className="mx-auto max-w-narrow">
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
              <Button asChild variant="primary" size="lg">
                <Link href="/contact">Request Bulk Quote</Link>
              </Button>
              <Link
                href="/become-buyer"
                className="text-17 text-[var(--accent-on-dark)] hover:underline"
              >
                Register your firm &rsaquo;
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />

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
