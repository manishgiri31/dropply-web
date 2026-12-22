import Link from "next/link";
import type { Metadata } from "next";
import { Wrench, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BreadcrumbJsonLd, ItemListJsonLd, WebPageJsonLd } from "@/components/seo/json-ld";

export const metadata: Metadata = {
  title: "Replacement Parts & Spares | Dropply Enterprises",
  description:
    "OEM replacement cartridges, hinge mounting plates, cistern flush valves, washers, and fasteners.",
};

const PARTS = [
  {
    name: "Hydraulic Hinge Clip-On Mounting Plates",
    compat: "Fits 35mm Cup Soft-Close Hinges",
    href: "/products?category=architectural-furniture-hardware",
  },
  {
    name: "Ceramic Disc Tap Cartridges (1/2\" & 3/4\")",
    compat: "Quarter-turn brass pillar & bib cocks",
    href: "/products?category=taps-valves-plumbing-fittings",
  },
  {
    name: "Dual-Flush Cistern Syphon & Seal Kit",
    compat: "Standard PVC & Slimline Cisterns",
    href: "/products?category=plastic-pvc-sanitaryware",
  },
  {
    name: "Telescopic Channel Ball-Bearing Stoppers",
    compat: "35mm & 45mm Heavy-Duty Channels",
    href: "/products?category=architectural-furniture-hardware",
  },
];

export default function ReplacementPartsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />
      <WebPageJsonLd
        title="Replacement Parts & Spares | Dropply Enterprises"
        description="OEM spare parts for architectural hardware, taps, and sanitaryware."
        path="/replacement-parts"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Replacement Parts", path: "/replacement-parts" },
        ]}
      />
      <ItemListJsonLd
        name="Replacement Parts"
        items={PARTS.map((p) => ({ name: p.name, url: p.href }))}
      />

      <main className="mx-auto w-full max-w-page flex-1 px-4 py-10 md:px-6 lg:px-8">
        <div className="flex items-center gap-2 text-12 font-semibold uppercase tracking-wide text-[var(--accent)]">
          <Wrench size={14} /> OEM Spares
        </div>
        <h1 className="mt-2 text-title-sm font-semibold tracking-tight md:text-title">
          Replacement Parts &amp; Spares
        </h1>
        <p className="mt-2 max-w-2xl text-body text-[var(--muted)]">
          Keep projects moving with verified spare cartridges, mounting plates, seals, and fasteners.
        </p>

        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {PARTS.map((part) => (
            <Link
              key={part.name}
              href={part.href}
              className="flex items-center justify-between rounded-[16px] border border-[var(--border)] bg-white p-5 transition-colors hover:border-[var(--accent)]"
            >
              <div>
                <div className="text-15 font-semibold text-[var(--ink)]">{part.name}</div>
                <div className="mt-1 text-13 text-[var(--muted)]">{part.compat}</div>
              </div>
              <ArrowRight size={16} className="shrink-0 text-[var(--accent)]" />
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
