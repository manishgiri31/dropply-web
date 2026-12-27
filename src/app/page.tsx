import Link from "next/link";
import { ArrowRight, Layers, Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { withRedisCache } from "@/lib/cache/catalog-cache";
import { getCategoryImage } from "@/lib/category-images";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { StoreProductCard } from "@/components/store/product-card";
import { FeaturedProductStack } from "@/components/home/featured-product-stack";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  MagneticElement,
  RevealSection,
  SplitFlapHeadline,
  SpotlightReveal,
  TiltCard,
} from "@/components/motion/creative-effects";
import {
  BackToTopButton,
  ScrollProgressBar,
  VerifiedReviewsSection,
} from "@/components/home/homepage-enhancements";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { categories, featuredProducts, productCount, rawReviews } = await withRedisCache(
    "catalog:home:v1",
    120,
    async () => {
      const [cats, prods, count, revs] = await Promise.all([
        prisma.category
          .findMany({
            where: { isActive: true },
            orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
            select: {
              id: true,
              name: true,
              slug: true,
              hsnDefault: true,
              image: true,
              _count: { select: { products: { where: { isActive: true } } } },
            },
          })
          .catch(() => []),
        prisma.product
          .findMany({
            where: { isActive: true },
            take: 12,
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              sku: true,
              name: true,
              slug: true,
              brand: true,
              description: true,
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
      return {
        categories: cats,
        featuredProducts: prods,
        productCount: count,
        rawReviews: revs,
      };
    }
  );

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
        {/* 1. Direct Product-First Hero */}
        <SpotlightReveal className="w-full border-b border-[var(--border-soft)] bg-[var(--surface)] py-10 px-4 md:py-14 md:px-6 lg:px-8">
          <div className="mx-auto grid max-w-page items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="font-mono text-12 font-semibold uppercase tracking-eyebrow text-[var(--accent)]">
                MANUFACTURER &amp; DIRECT SELLER · {productCount > 0 ? `${productCount} LIVE SKUS` : "FACTORY CATALOG"}
              </p>
              <h1 className="mt-3 text-[clamp(32px,5vw,52px)] font-semibold leading-[1.06] tracking-hero-tight text-[var(--ink)]">
                Buy{" "}
                <SplitFlapHeadline
                  words={["Gratings", "Couplings", "Soap Dishes", "Towel Rings"]}
                />{" "}
                factory-direct.
              </h1>

              {/* Direct Product Search */}
              <form
                action="/products"
                method="GET"
                className="mt-6 flex max-w-lg items-center gap-2"
              >
                <div className="relative flex-1">
                  <Search
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                  />
                  <input
                    type="search"
                    name="q"
                    placeholder="Search SKU, product name, or HSN..."
                    aria-label="Search factory-direct products"
                    className="h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface-alt)] pl-10 pr-4 text-14 text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <Button type="submit" variant="primary" size="md">
                  Search
                </Button>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <MagneticElement>
                  <Button asChild variant="primary" size="lg">
                    <Link href="/products" className="group">
                      Shop All Products
                      <ArrowRight
                        size={16}
                        className="transition-transform duration-200 group-hover:translate-x-1"
                      />
                    </Link>
                  </Button>
                </MagneticElement>
                <Button asChild variant="secondary" size="lg">
                  <Link href="/categories">All Segments</Link>
                </Button>
              </div>

              {/* Direct Segment Quick-Links */}
              {categories.length > 0 && (
                <div className="mt-6 flex flex-wrap items-center gap-2">
                  {categories.slice(0, 6).map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/categories/${cat.slug}`}
                      className="rounded-pill border border-[var(--border)] bg-[var(--surface-alt)] px-3.5 py-1 text-12 font-medium text-[var(--ink-muted-80)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5">
              <FeaturedProductStack products={featuredProducts.slice(0, 3)} />
            </div>
          </div>
        </SpotlightReveal>

        {/* 2. Shop by Segment */}
        {categories.length > 0 && (
          <section className="w-full bg-[var(--surface-alt)] py-14 px-4 md:px-6 lg:px-8">
            <div className="mx-auto max-w-page">
              <RevealSection className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
                <h2 className="text-[clamp(24px,3.5vw,32px)] font-semibold leading-[1.1] tracking-tight text-[var(--ink)]">
                  Shop by Segment
                </h2>
                <Link
                  href="/categories"
                  className="text-14 font-semibold text-[var(--accent)] hover:underline"
                >
                  All segments &rsaquo;
                </Link>
              </RevealSection>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {categories.slice(0, 8).map((cat, idx) => {
                  const imgSrc = getCategoryImage(cat.slug, cat.hsnDefault, cat.image);
                  const count = cat._count.products;

                  return (
                    <RevealSection key={cat.id} delay={(idx % 4) * 0.04}>
                      <Link href={`/categories/${cat.slug}`} className="group block h-full">
                        <TiltCard className="h-full">
                          <Card
                            interactive
                            pad="none"
                            className="flex h-full flex-col overflow-hidden bg-[var(--surface)] transition-colors duration-200 group-hover:border-[var(--accent)]/60"
                          >
                            <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--border-soft)] bg-[var(--surface-alt)]">
                              {imgSrc ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={imgSrc}
                                  alt={cat.name}
                                  loading="lazy"
                                  decoding="async"
                                  className="h-full w-full object-cover transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-[1.04]"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center">
                                  <Layers size={24} className="text-[var(--ink-muted)]" />
                                </div>
                              )}
                              <span className="absolute left-2.5 top-2.5 rounded-xs border border-[var(--border)] bg-[var(--surface)]/95 px-2 py-0.5 font-mono text-10 font-semibold text-[var(--ink)]">
                                HSN {cat.hsnDefault || "7324"}
                              </span>
                            </div>

                            <div className="flex flex-1 flex-col justify-between p-4">
                              <h3 className="text-16 font-semibold leading-[1.24] tracking-body-tight text-[var(--ink)] group-hover:text-[var(--accent)]">
                                {cat.name}
                              </h3>

                              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-soft)] pt-3 text-12">
                                <span className="font-semibold tnum text-[var(--ink)]">
                                  {count} {count === 1 ? "SKU" : "SKUs"}
                                </span>
                                <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent)]">
                                  Browse
                                  <ArrowRight
                                    size={12}
                                    className="transition-transform duration-200 group-hover:translate-x-1"
                                  />
                                </span>
                              </div>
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
        )}

        {/* 3. Factory-Direct Products Grid */}
        <section className="w-full border-t border-[var(--border-soft)] bg-[var(--surface)] py-14 px-4 md:px-6 lg:px-8">
          <div className="mx-auto max-w-page">
            <RevealSection className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <h2 className="text-[clamp(26px,3.8vw,36px)] font-semibold leading-[1.1] tracking-tight text-[var(--ink)]">
                Factory-Direct Products
              </h2>
              <Link
                href="/products"
                className="text-14 font-semibold text-[var(--accent)] hover:underline"
              >
                View all products &rsaquo;
              </Link>
            </RevealSection>

            {featuredProducts.length > 0 ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {featuredProducts.map((product, idx) => (
                  <RevealSection key={product.id} delay={(idx % 4) * 0.04}>
                    <StoreProductCard product={product} />
                  </RevealSection>
                ))}
              </div>
            ) : (
              <Card surface="alt" pad="lg" className="text-center">
                <h3 className="text-21 font-semibold text-[var(--ink)]">
                  Catalog is updating
                </h3>
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  <Button asChild variant="primary">
                    <Link href="/products">All Products</Link>
                  </Button>
                </div>
              </Card>
            )}
          </div>
        </section>

        {/* 4. Verified Product Reviews (only when real reviews exist) */}
        {approvedReviews.length > 0 && (
          <VerifiedReviewsSection reviews={approvedReviews} />
        )}

        {/* 5. Direct Bulk Order CTA */}
        <section className="surface-invert w-full bg-[var(--surface-tile-1)] py-12 px-4 text-center text-white md:px-6 lg:px-8">
          <RevealSection className="mx-auto max-w-narrow">
            <h2 className="text-[clamp(24px,3.8vw,32px)] font-semibold leading-[1.1] tracking-tight text-white">
              Need bulk carton or container pricing?
            </h2>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
              <MagneticElement>
                <Button asChild variant="primary" size="lg">
                  <Link href="/products">Browse All Products</Link>
                </Button>
              </MagneticElement>
              <Button asChild variant="secondary" size="lg">
                <Link href="/contact">Request Bulk Quote</Link>
              </Button>
            </div>
          </RevealSection>
        </section>
      </main>

      <Footer />
      <BackToTopButton />

      {/* Sticky Mobile Conversion Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t border-[var(--border)] bg-[var(--surface)]/95 px-4 py-2.5 backdrop-blur-md md:hidden print:hidden">
        <Button asChild variant="primary" size="sm" className="flex-1">
          <Link href="/products">All Products</Link>
        </Button>
        <Button asChild variant="secondary" size="sm" className="flex-1">
          <Link href="/categories">Segments</Link>
        </Button>
      </div>
    </div>
  );
}
