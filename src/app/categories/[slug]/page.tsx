import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { StoreProductCard } from "@/components/store/product-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RevealSection } from "@/components/motion/creative-effects";
import { BreadcrumbJsonLd, ItemListJsonLd, WebPageJsonLd } from "@/components/seo/json-ld";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await prisma.category
    .findUnique({ where: { slug }, select: { name: true, description: true, hsnDefault: true } })
    .catch(() => null);

  if (!category) {
    return { title: "Category Not Found | Dropply Enterprises" };
  }

  return {
    title: `${category.name} (HSN ${category.hsnDefault || "Wholesale"}) | Dropply Enterprises`,
    description:
      category.description ||
      `Buy factory-direct ${category.name} cartons with volume slab pricing and GST invoicing.`,
    alternates: { canonical: `https://dropply.in/categories/${slug}` },
  };
}

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [category, allCategories] = await Promise.all([
    prisma.category.findUnique({
      where: { slug },
      include: {
        products: {
          where: { isActive: true },
          orderBy: { createdAt: "desc" },
          include: {
            category: { select: { name: true, slug: true } },
            supplier: { select: { firmName: true, supplierCode: true } },
            variants: {
              where: { isActive: true },
              orderBy: { baseBuyerPrice: "asc" },
              include: { pricingSlabs: { orderBy: { minPacks: "asc" } } },
            },
          },
        },
      },
    }),
    prisma.category
      .findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: { id: true, name: true, slug: true },
      })
      .catch(() => []),
  ]);

  if (!category) notFound();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface)] text-[var(--ink)]">
      <WebPageJsonLd
        title={`${category.name} | Dropply Enterprises`}
        description={category.description || `Wholesale ${category.name} catalog.`}
        path={`/categories/${category.slug}`}
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Categories", path: "/categories" },
          { name: category.name, path: `/categories/${category.slug}` },
        ]}
      />
      <ItemListJsonLd
        name={category.name}
        items={category.products.map((p) => ({
          name: p.name,
          url: `/products/${p.slug}`,
          image: p.images[0],
        }))}
      />

      <Navbar />
      <main id="main" className="mx-auto w-full max-w-page flex-1 px-4 py-8 md:px-6 md:py-10 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-12 text-[var(--muted)]">
          <Link href="/" className="hover:text-[var(--accent)]">Home</Link>
          <span>/</span>
          <Link href="/categories" className="hover:text-[var(--accent)]">Categories</Link>
          <span>/</span>
          <span className="font-medium text-[var(--ink)]">{category.name}</span>
        </nav>

        <Link
          href="/categories"
          className="inline-flex items-center gap-1.5 text-13 font-medium text-[var(--accent)] hover:underline"
        >
          <ArrowLeft size={14} /> All categories
        </Link>

        <RevealSection className="mt-4 border-b border-[var(--border)] pb-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-12 font-semibold uppercase tracking-eyebrow text-[var(--accent)]">
                HSN {category.hsnDefault || "Wholesale"}
              </p>
              <h1 className="mt-2 text-[clamp(28px,4vw,40px)] font-semibold leading-[1.1] tracking-tight text-[var(--ink)]">
                {category.name}
              </h1>
              {category.description && (
                <p className="mt-2 max-w-[60ch] text-15 text-[var(--muted)]">
                  {category.description}
                </p>
              )}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-14 font-semibold tnum text-[var(--ink)]">
                {category.products.length} {category.products.length === 1 ? "SKU" : "SKUs"}
              </span>
              <Button asChild variant="secondary" size="sm">
                <Link href={`/products?category=${category.slug}`}>Filter &amp; Sort</Link>
              </Button>
            </div>
          </div>

          {allCategories.length > 1 && (
            <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-1">
              {allCategories.map((c) => {
                const active = c.slug === category.slug;
                return (
                  <Link
                    key={c.id}
                    href={`/categories/${c.slug}`}
                    className={`shrink-0 rounded-pill border px-4 py-1.5 text-12 font-semibold transition-colors ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted-80)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {c.name}
                  </Link>
                );
              })}
            </div>
          )}
        </RevealSection>

        {category.products.length === 0 ? (
          <Card surface="alt" pad="lg" className="mt-10 text-center">
            <h2 className="text-21 font-semibold text-[var(--ink)]">
              No active SKUs in this category yet
            </h2>
            <p className="mt-2 text-14 text-[var(--muted)]">
              Explore all wholesale categories or request a bulk quote.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Button asChild variant="primary">
                <Link href="/products">Browse All Products</Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/contact">Bulk Enquiry</Link>
              </Button>
            </div>
          </Card>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {category.products.map((product, idx) => (
              <RevealSection key={product.id} delay={(idx % 4) * 0.05}>
                <StoreProductCard product={product} />
              </RevealSection>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
