import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/technical";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Building Material HSN Categories",
  description:
    "Browse wholesale building material verticals: HSN 8302 Hardware, 7318 Fasteners, 4412 Plywood, 3922 Plastic Sanitaryware, and 8481 Taps & Valves.",
};

export default async function CategoriesPage() {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { products: { where: { isActive: true } } } },
    },
  });

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="mx-auto w-full max-w-page flex-1 px-4 py-12 bp-md:px-6">
        <Eyebrow>HSN Trade Directory</Eyebrow>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-neutral-900">
          Building Materials &amp; Hardware Verticals
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-neutral-600">
          Direct factory box pricing structured by GST HSN codes across India&apos;s wholesale hardware and sanitaryware trade.
        </p>

        <div className="mt-8 grid gap-5 bp-md:grid-cols-2 bp-lg:grid-cols-3">
          {categories.map((cat) => (
            <Link key={cat.id} href={`/categories/${cat.slug}`} className="group block">
              <Card className="h-full p-6 transition-colors group-hover:border-neutral-900">
                <div className="flex items-center justify-between">
                  <span className="rounded bg-neutral-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-neutral-700">
                    HSN {cat.hsnDefault || "B2B"}
                  </span>
                  <Layers className="h-4 w-4 text-neutral-400 group-hover:text-[#DC2626]" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-neutral-900">{cat.name}</h2>
                <p className="mt-2 line-clamp-2 text-sm text-neutral-600">
                  {cat.description || "Wholesale carton packs with multi-tier slab pricing."}
                </p>
                <div className="mt-4 flex items-center justify-between text-xs font-medium text-neutral-700">
                  <span>{cat._count.products} active SKU(s)</span>
                  <span className="inline-flex items-center gap-1 group-hover:text-[#DC2626]">
                    Explore <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
