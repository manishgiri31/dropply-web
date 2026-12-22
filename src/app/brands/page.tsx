import Link from "next/link";
import type { Metadata } from "next";
import { Award, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BreadcrumbJsonLd, ItemListJsonLd, JsonLd, WebPageJsonLd } from "@/components/seo/json-ld";

export const metadata: Metadata = {
  title: "Shop by Brand | Dropply Enterprises",
  description:
    "Authorized B2B wholesale supply from verified Indian hardware, plywood, fastener, and sanitaryware manufacturers.",
};

const BRANDS = [
  {
    name: "Dropply Pro",
    specialty: "Architectural & Furniture Hardware",
    origin: "Yamuna Nagar, Haryana",
    query: "Dropply",
  },
  {
    name: "Hettich-Spec Trade",
    specialty: "Soft-Close Hinges & Telescopic Channels",
    origin: "OEM Trade Line",
    query: "hinge",
  },
  {
    name: "Jagadhri Brass Works",
    specialty: "Forged Brass Taps & Angle Valves",
    origin: "Jagadhri, Haryana",
    query: "brass",
  },
  {
    name: "Yamuna Marine Ply",
    specialty: "IS:710 BWP Plywood & Blockboards",
    origin: "Yamuna Nagar, Haryana",
    query: "plywood",
  },
  {
    name: "Apex Fasteners",
    specialty: "Drywall Screws, Bolts & Anchors",
    origin: "Ludhiana & Haryana",
    query: "screw",
  },
  {
    name: "AquaFlow Sanitary",
    specialty: "PVC Cisterns & PTMT Bath Fittings",
    origin: "Delhi NCR & Haryana",
    query: "pvc",
  },
];

export default function BrandsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />
      <WebPageJsonLd
        title="Shop by Brand | Dropply Enterprises"
        description="Verified B2B hardware, plywood, fastener, and sanitaryware brands."
        path="/brands"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Brands", path: "/brands" },
        ]}
      />
      <ItemListJsonLd
        name="Dropply Authorized Brands"
        items={BRANDS.map((b) => ({
          name: b.name,
          url: `/products?q=${encodeURIComponent(b.query)}`,
        }))}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Brand",
          name: "Dropply Enterprises",
          url: "https://dropply.in/brands",
        }}
      />

      <main className="mx-auto w-full max-w-page flex-1 px-4 py-10 md:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-12 font-semibold uppercase tracking-wide text-[var(--accent)]">
            Verified Manufacturers
          </p>
          <h1 className="mt-2 text-title-sm font-semibold tracking-tight md:text-title">
            Shop by Brand
          </h1>
          <p className="mt-3 text-body text-[var(--muted)]">
            Every brand on Dropply ships factory-direct with HSN-verified GST invoicing and batch traceability.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {BRANDS.map((brand) => (
            <Link
              key={brand.name}
              href={`/products?q=${encodeURIComponent(brand.query)}`}
              className="group rounded-[18px] border border-[var(--border)] bg-white p-6 transition-colors hover:border-[var(--accent)]"
            >
              <div className="flex items-center justify-between">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-[var(--surface-alt)] text-[var(--accent)]">
                  <Award size={20} />
                </div>
                <span className="text-12 text-[var(--muted)]">{brand.origin}</span>
              </div>
              <h2 className="mt-4 text-lg font-semibold text-[var(--ink)] group-hover:text-[var(--accent)]">
                {brand.name}
              </h2>
              <p className="mt-1 text-14 text-[var(--muted)]">{brand.specialty}</p>
              <div className="mt-5 inline-flex items-center gap-1.5 text-13 font-semibold text-[var(--accent)]">
                Explore SKUs <ArrowRight size={14} />
              </div>
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
