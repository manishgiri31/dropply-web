import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { StoreProductCard } from "@/components/store/product-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const category = await prisma.category.findUnique({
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
  });

  if (!category) notFound();

  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />
      <main id="main" className="mx-auto w-full max-w-page flex-1 px-4 py-10 md:px-6 lg:px-8">
        <Link
          href="/categories"
          className="inline-flex items-center gap-1.5 text-14 text-[var(--accent)] hover:underline"
        >
          <ArrowLeft size={14} /> All categories
        </Link>

        <div className="mt-4 border-b border-[var(--border)] pb-8">
          <p className="font-mono text-12 font-semibold uppercase tracking-eyebrow text-[var(--muted)]">
            HSN {category.hsnDefault || "Wholesale"}
          </p>
          <h1 className="mt-2 text-[clamp(28px,4vw,40px)] font-semibold leading-[1.1] tracking-tight text-[var(--ink)]">
            {category.name}
          </h1>
          {category.description && (
            <p className="mt-2 max-w-[60ch] text-17 text-[var(--muted)]">
              {category.description}
            </p>
          )}
        </div>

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
            {category.products.map((product) => (
              <StoreProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
