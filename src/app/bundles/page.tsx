import Link from "next/link";
import type { Metadata } from "next";
import { Layers, CheckCircle2, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BreadcrumbJsonLd, ItemListJsonLd, WebPageJsonLd } from "@/components/seo/json-ld";
import { formatCurrency } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Trade Bundles & Project Kits | Dropply Enterprises",
  description:
    "Pre-matched wholesale hardware, fastener, and sanitaryware bundles with carton slab savings.",
};

const BUNDLES = [
  {
    name: "Modular Kitchen 10-Cabinet Hardware Kit",
    sku: "BND-KIT-01",
    price: 12450,
    savings: "Save 14%",
    includes: [
      "20 × Hydraulic Soft-Close Hinges (110°)",
      "10 Pairs × 18-inch Telescopic Drawer Channels",
      "20 × SS Cabinet Handles + Chipboard Screws",
    ],
    href: "/products?category=architectural-furniture-hardware",
  },
  {
    name: "Bathroom Sanitary & Plumbing Combo",
    sku: "BND-BATH-02",
    price: 8900,
    savings: "Save 12%",
    includes: [
      "2 × Dual-Flush PVC Cisterns",
      "4 × Forged Brass Angle Valves + Bib Cocks",
      "2 × Anti-Cockroach SS Floor Traps",
    ],
    href: "/products?category=plastic-pvc-sanitaryware",
  },
  {
    name: "Contractor Fastener & Anchor Master Pack",
    sku: "BND-FAST-03",
    price: 5600,
    savings: "Save 16%",
    includes: [
      "5 Boxes × Drywall Gypsum Screws (25mm / 38mm)",
      "3 Boxes × Chipboard Wood Screws",
      "2 Boxes × Wedge Anchor Fasteners",
    ],
    href: "/products?category=screws-bolts-fasteners",
  },
];

export default function BundlesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />
      <WebPageJsonLd
        title="Trade Bundles & Project Kits | Dropply Enterprises"
        description="Pre-matched wholesale hardware and sanitaryware project bundles."
        path="/bundles"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Bundles", path: "/bundles" },
        ]}
      />
      <ItemListJsonLd
        name="Dropply Trade Bundles"
        items={BUNDLES.map((b) => ({ name: b.name, url: b.href, price: b.price }))}
      />

      <main className="mx-auto w-full max-w-page flex-1 px-4 py-10 md:px-6 lg:px-8">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-12 font-semibold uppercase tracking-wide text-[var(--accent)]">
            <Layers size={14} /> Project Kits
          </div>
          <h1 className="mt-2 text-title-sm font-semibold tracking-tight md:text-title">
            Wholesale Trade Bundles
          </h1>
          <p className="mt-3 text-body text-[var(--muted)]">
            Pre-matched components verified for thread, gauge, and mounting compatibility—packed for immediate dispatch.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {BUNDLES.map((bundle) => (
            <div
              key={bundle.sku}
              className="flex flex-col justify-between rounded-[18px] border border-[var(--border)] bg-white p-6"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-12 text-[var(--muted)]">{bundle.sku}</span>
                  <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-12 font-semibold text-[var(--accent)]">
                    {bundle.savings}
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-semibold text-[var(--ink)]">{bundle.name}</h2>
                <div className="mt-2 tnum text-2xl font-semibold text-[var(--ink)]">
                  {formatCurrency(bundle.price)}{" "}
                  <span className="text-12 font-normal text-[var(--muted)]">Ex-GST</span>
                </div>
                <ul className="mt-5 space-y-2.5 text-14 text-[var(--muted)]">
                  {bundle.includes.map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href={bundle.href}
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-5 py-2.5 text-13 font-semibold text-white transition-colors hover:bg-[var(--accent)]"
              >
                Build This Bundle <ArrowRight size={14} />
              </Link>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
