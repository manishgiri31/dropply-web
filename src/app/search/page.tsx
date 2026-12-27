import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { StoreProductCard } from "@/components/store/product-card";
import { SiteSearch } from "@/components/search/site-search";
import { Eyebrow } from "@/components/ui/technical";

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim() || "";

  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { sku: { contains: q, mode: "insensitive" } },
              { hsnCode: { contains: q, mode: "insensitive" } },
              { brand: { contains: q, mode: "insensitive" } },
              { material: { contains: q, mode: "insensitive" } },
              { specCode: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      category: { select: { name: true, slug: true } },
      supplier: { select: { firmName: true, supplierCode: true } },
      variants: {
        where: { isActive: true },
        orderBy: { baseBuyerPrice: "asc" },
        include: { pricingSlabs: { orderBy: { minPacks: "asc" } } },
      },
    },
    take: 40,
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface)] text-[var(--ink)]">
      <Navbar />
      <main className="mx-auto w-full max-w-page flex-1 px-4 py-10 bp-md:px-6">
        <Eyebrow>Catalog Search</Eyebrow>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink)]">
          {q ? `Search results for "${q}"` : "Search Wholesale Building Materials"}
        </h1>
        <div className="mt-4 max-w-xl">
          <SiteSearch />
        </div>

        <p className="mt-4 text-xs font-mono text-[var(--muted)]">
          {products.length} product(s) matched
        </p>

        {products.length === 0 ? (
          <div className="py-16 text-center text-sm text-[var(--muted)]">
            No building material SKUs matched &quot;{q}&quot;. Try searching by HSN code (e.g.{" "}
            <Link href="/search?q=8302" className="underline text-[var(--ink)]">
              8302
            </Link>
            ,{" "}
            <Link href="/search?q=7318" className="underline text-[var(--ink)]">
              7318
            </Link>
            ,{" "}
            <Link href="/search?q=4412" className="underline text-[var(--ink)]">
              4412
            </Link>
            ) or browse the{" "}
            <Link href="/products" className="underline text-[var(--ink)]">
              full catalog
            </Link>
            .
          </div>
        ) : (
          <div className="mt-6 grid gap-5 bp-md:grid-cols-2 bp-lg:grid-cols-4">
            {products.map((product) => (
              <StoreProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
