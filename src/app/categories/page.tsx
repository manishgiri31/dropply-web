import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { withRedisCache } from "@/lib/cache/catalog-cache";
import { getCategoryImage } from "@/lib/category-images";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card } from "@/components/ui/card";
import { RevealSection, TiltCard } from "@/components/motion/creative-effects";
import { BreadcrumbJsonLd, ItemListJsonLd, WebPageJsonLd } from "@/components/seo/json-ld";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Building Material HSN Categories | Dropply Enterprises",
  description:
    "Browse factory-direct product lines: HSN 8302 Hardware, 7318 Fasteners, 4412 Plywood, 3922 Plastic Sanitaryware, and 8481 Taps & Valves.",
};

export default async function CategoriesPage() {
  const categories = await withRedisCache("catalog:categories:v1", 120, () =>
    prisma.category
      .findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        include: {
          _count: { select: { products: { where: { isActive: true } } } },
          products: {
            where: { isActive: true },
            take: 1,
            select: { images: true },
          },
        },
      })
      .catch(() => [])
  );

  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface)] text-[var(--ink)]">
      <WebPageJsonLd
        title="Building Material HSN Categories | Dropply Enterprises"
        description="HSN-organized building materials and architectural hardware product lines."
        path="/categories"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Categories", path: "/categories" },
        ]}
      />
      <ItemListJsonLd
        name="Dropply HSN Categories"
        items={categories.map((c) => ({
          name: c.name,
          url: `/categories/${c.slug}`,
        }))}
      />

      <Navbar />
      <main id="main" className="mx-auto w-full max-w-page flex-1 px-4 py-10 md:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-12 text-[var(--muted)]">
          <Link href="/" className="hover:text-[var(--accent)]">Home</Link>
          <span>/</span>
          <span className="font-medium text-[var(--ink)]">Categories</span>
        </nav>

        <RevealSection className="border-b border-[var(--border)] pb-6">
          <p className="font-mono text-12 font-semibold uppercase tracking-eyebrow text-[var(--accent)]">
            HSN Product Directory
          </p>
          <h1 className="mt-2 text-[clamp(28px,4vw,40px)] font-semibold leading-[1.1] tracking-tight text-[var(--ink)]">
            Product Categories
          </h1>
        </RevealSection>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat, idx) => {
            const imgSrc = getCategoryImage(
              cat.slug,
              cat.hsnDefault,
              cat.image ?? cat.products[0]?.images?.[0]
            );

            return (
              <RevealSection key={cat.id} delay={idx * 0.05}>
                <Link href={`/categories/${cat.slug}`} className="group block h-full">
                  <TiltCard className="h-full">
                    <Card
                      interactive
                      pad="none"
                      className="flex h-full flex-col overflow-hidden bg-[var(--surface)] transition-colors group-hover:border-[var(--accent)]/60"
                    >
                      {/* Classification Picture */}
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
                            <Layers className="h-10 w-10 text-[var(--ink-muted)]" />
                          </div>
                        )}
                        <span className="absolute left-3 top-3 rounded-xs border border-[var(--border)] bg-[var(--surface)]/95 px-2.5 py-1 font-mono text-11 font-semibold text-[var(--ink)]">
                          HSN {cat.hsnDefault || "B2B"}
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-5">
                        <h2 className="text-lg font-semibold text-[var(--ink)] group-hover:text-[var(--accent)]">
                          {cat.name}
                        </h2>
                        <div className="mt-4 flex items-center justify-between border-t border-[var(--border-soft)] pt-3.5 text-12 font-semibold">
                          <span className="tnum text-[var(--ink)]">{cat._count.products} active SKU(s)</span>
                          <span className="inline-flex items-center gap-1 text-[var(--accent)]">
                            Explore
                            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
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
      </main>
      <Footer />
    </div>
  );
}
