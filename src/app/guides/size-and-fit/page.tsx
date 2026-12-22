import Link from "next/link";
import type { Metadata } from "next";
import { Ruler } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BlogPostingJsonLd, BreadcrumbJsonLd, WebPageJsonLd } from "@/components/seo/json-ld";

export const metadata: Metadata = {
  title: "Size & Fit Guides | Dropply Enterprises",
  description:
    "Standard sizing charts for cabinet hinges, drawer channels, drywall screws, plywood thickness, and plumbing threads.",
};

const CHARTS = [
  { item: "Soft-Close Cabinet Hinges", spec: "35mm Cup Diameter · 0mm / 8mm / 16mm Overlay (Full, Half, Inset)" },
  { item: "Telescopic Drawer Channels", spec: "10\", 12\", 14\", 16\", 18\", 20\", 22\" · 45mm Width · 45kg Load" },
  { item: "Drywall Gypsum Screws", spec: "25mm (1\"), 38mm (1.5\"), 50mm (2\") · #6 / #8 Coarse & Fine Thread" },
  { item: "Plumbing Brass Threads", spec: "1/2\" BSP (15mm) & 3/4\" BSP (20mm) Standard Indian Pipe Threads" },
  { item: "BWP Marine Plywood", spec: "6mm, 9mm, 12mm, 16mm, 19mm · 8×4 ft Standard Sheet" },
];

export default function SizeAndFitGuidePage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />
      <WebPageJsonLd
        title="Size & Fit Guides | Dropply Enterprises"
        description="Dimension and sizing reference for hardware, fasteners, plywood, and plumbing."
        path="/guides/size-and-fit"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Size & Fit Guides", path: "/guides/size-and-fit" },
        ]}
      />
      <BlogPostingJsonLd
        headline="Hardware, Fastener & Plumbing Size & Fit Reference"
        description="Standard Indian construction sizing tables for hinges, drawer slides, screws, and BSP threads."
        path="/guides/size-and-fit"
        authorName="Vikram Mehta"
        authorRole="Technical Standards Lead"
        datePublished="2026-12-01"
      />

      <main className="mx-auto w-full max-w-page flex-1 px-4 py-10 md:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-12 font-semibold uppercase tracking-wide text-[var(--accent)]">
            <Ruler size={14} /> Sizing Reference
          </div>
          <h1 className="mt-2 text-title-sm font-semibold tracking-tight md:text-title">
            Size &amp; Fit Guides
          </h1>
          <p className="mt-2 text-body text-[var(--muted)]">
            Verify cup sizes, overlay clearances, drawer lengths, and BSP thread standards before ordering bulk cartons.
          </p>

          <div className="mt-8 divide-y divide-[var(--border)] rounded-[18px] border border-[var(--border)] bg-white">
            {CHARTS.map((c) => (
              <div key={c.item} className="flex flex-col justify-between gap-2 p-5 sm:flex-row sm:items-center">
                <div className="font-semibold text-[var(--ink)]">{c.item}</div>
                <div className="font-mono text-13 text-[var(--muted)]">{c.spec}</div>
              </div>
            ))}
          </div>

          <div className="mt-8">
            <Link href="/products" className="text-14 font-semibold text-[var(--accent)] hover:underline">
              Browse Matching SKUs &rarr;
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
