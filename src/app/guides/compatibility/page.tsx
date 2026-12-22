import Link from "next/link";
import type { Metadata } from "next";
import { Puzzle } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BlogPostingJsonLd, BreadcrumbJsonLd, WebPageJsonLd } from "@/components/seo/json-ld";

export const metadata: Metadata = {
  title: "Compatibility Guides | Dropply Enterprises",
  description:
    "Match board thicknesses, screw gauges, hinge overlays, and plumbing valve thread sizes without site rework.",
};

const PAIRS = [
  {
    primary: "18mm / 19mm BWP Plywood",
    compatible: "35mm Cup Soft-Close Hinges + 4×16mm Chipboard Screws",
  },
  {
    primary: "Gypsum Board Partition (12.5mm)",
    compatible: "25mm Black Phosphate Drywall Screws + Nylon Plugs",
  },
  {
    primary: "1/2\" Concealed Wall Mixer",
    compatible: "1/2\" BSP Forged Brass Angle Valves + PTFE Tape",
  },
  {
    primary: "Heavy Wooden Main Door (40–50mm)",
    compatible: "5\"×3\"×3mm SS 304 Ball-Bearing Hinges + 65kg Door Closer",
  },
];

export default function CompatibilityGuidePage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />
      <WebPageJsonLd
        title="Compatibility Guides | Dropply Enterprises"
        description="Component compatibility matrix for hardware, plywood, and plumbing."
        path="/guides/compatibility"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Compatibility Guides", path: "/guides/compatibility" },
        ]}
      />
      <BlogPostingJsonLd
        headline="Hardware & Plumbing Compatibility Matrix"
        description="Avoid site mismatches by pairing the right screw gauge, hinge overlay, and BSP fittings."
        path="/guides/compatibility"
        authorName="Vikram Mehta"
        authorRole="Technical Standards Lead"
        datePublished="2026-12-01"
      />

      <main className="mx-auto w-full max-w-page flex-1 px-4 py-10 md:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-12 font-semibold uppercase tracking-wide text-[var(--accent)]">
            <Puzzle size={14} /> Engineering Matrix
          </div>
          <h1 className="mt-2 text-title-sm font-semibold tracking-tight md:text-title">
            Compatibility Guides
          </h1>
          <p className="mt-2 text-body text-[var(--muted)]">
            Verified component pairings to eliminate site rework across carpentry and plumbing installations.
          </p>

          <div className="mt-8 space-y-4">
            {PAIRS.map((p) => (
              <div key={p.primary} className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)] p-5">
                <div className="text-12 font-semibold uppercase tracking-wide text-[var(--muted)]">
                  Base Material / Fixture
                </div>
                <div className="mt-1 text-15 font-semibold text-[var(--ink)]">{p.primary}</div>
                <div className="mt-3 text-13 text-[var(--accent)]">
                  Recommended Pairing: <span className="font-semibold text-[var(--ink)]">{p.compatible}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8">
            <Link href="/replacement-parts" className="text-14 font-semibold text-[var(--accent)] hover:underline">
              Browse Compatible Replacement Parts &rarr;
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
