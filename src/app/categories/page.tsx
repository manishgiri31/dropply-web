import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card } from "@/components/ui/card";
import { RevealSection, TiltCard } from "@/components/motion/creative-effects";
import { BreadcrumbJsonLd, ItemListJsonLd, WebPageJsonLd } from "@/components/seo/json-ld";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Building Material HSN Categories | Dropply Enterprises",
  description:
    "Browse wholesale building material verticals: HSN 8302 Hardware, 7318 Fasteners, 4412 Plywood, 3922 Plastic Sanitaryware, and 8481 Taps & Valves.",
};

export default async function CategoriesPage() {
  const categories = await prisma.category
    .findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        _count: { select: { products: { where: { isActive: true } } } },
      },
    })
    .catch(() => []);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface)] text-[var(--ink)]">
      <WebPageJsonLd
        title="Building Material HSN Categories | Dropply Enterprises"
        description="HSN-organized wholesale building materials and architectural hardware verticals."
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

        <RevealSection className="border-b border-[var(--border)] pb-8">
          <p className="font-mono text-12 font-semibold uppercase tracking-eyebrow text-[var(--accent)]">
            HSN Trade Directory
          </p>
          <h1 className="mt-2 text-[clamp(28px,4vw,40px)] font-semibold leading-[1.1] tracking-tight text-[var(--ink)]">
            Building Materials &amp; Hardware Verticals
          </h1>
          <p className="mt-2 max-w-2xl text-15 text-[var(--muted)]">
            Direct factory box pricing structured by GST HSN codes across India&apos;s wholesale hardware and sanitaryware trade.
          </p>
        </RevealSection>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat, idx) => (
            <RevealSection key={cat.id} delay={idx * 0.05}>
              <Link href={`/categories/${cat.slug}`} className="group block h-full">
                <TiltCard className="h-full">
                  <Card
                    interactive
                    pad="md"
                    className="flex h-full flex-col justify-between bg-[var(--surface)] transition-colors group-hover:border-[var(--accent)]/60"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded-xs bg-[var(--surface-alt)] px-2.5 py-1 font-mono text-11 font-semibold text-[var(--ink-muted-80)]">
                          HSN {cat.hsnDefault || "B2B"}
                        </span>
                        <Layers className="h-4 w-4 text-[var(--muted)] transition-colors group-hover:text-[var(--accent)]" />
                      </div>
                      <h2 className="mt-4 text-lg font-semibold text-[var(--ink)] group-hover:text-[var(--accent)]">
                        {cat.name}
                      </h2>
                      <p className="mt-2 line-clamp-2 text-14 text-[var(--muted)]">
                        {cat.description || "Wholesale carton packs with multi-tier slab pricing."}
                      </p>
                    </div>
                    <div className="mt-6 flex items-center justify-between border-t border-[var(--border-soft)] pt-3.5 text-12 font-semibold">
                      <span className="tnum text-[var(--ink)]">{cat._count.products} active SKU(s)</span>
                      <span className="inline-flex items-center gap-1 text-[var(--accent)]">
                        Explore
                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                      </span>
                    </div>
                  </Card>
                </TiltCard>
              </Link>
            </RevealSection>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
