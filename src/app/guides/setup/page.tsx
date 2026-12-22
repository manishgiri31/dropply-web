import Link from "next/link";
import type { Metadata } from "next";
import { Wrench } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BlogPostingJsonLd, BreadcrumbJsonLd, WebPageJsonLd } from "@/components/seo/json-ld";

export const metadata: Metadata = {
  title: "Product Setup & Care Guides | Dropply Enterprises",
  description:
    "Step-by-step installation, alignment, and maintenance guides for soft-close hinges, channels, cisterns, and brass taps.",
};

const GUIDES = [
  {
    title: "3D Adjustment on Hydraulic Soft-Close Hinges",
    steps: [
      "Bore 35mm cup hole at 22.5mm center from door edge (depth 11.5mm).",
      "Snap hinge onto clip-on mounting plate until audible click.",
      "Use front cam screw for overlay (±2mm), rear cam for depth, and plate slots for height.",
    ],
  },
  {
    title: "Telescopic Drawer Channel Alignment",
    steps: [
      "Maintain exact 12.7mm side clearance on both sides of the drawer box.",
      "Fix outer member level inside carcass before sliding inner member onto drawer.",
      "Cycle drawer 3 times to seat ball bearings evenly.",
    ],
  },
  {
    title: "Forged Brass Tap & Angle Valve Care",
    steps: [
      "Flush supply lines before tightening ceramic disc cartridges to prevent grit scoring.",
      "Use PTFE thread tape on 1/2\" BSP threads; avoid over-torquing chrome bodies.",
      "Wipe CP finishes with a soft dry cloth; never use hydrochloric acid cleaners.",
    ],
  },
];

export default function SetupGuidePage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />
      <WebPageJsonLd
        title="Product Setup & Care Guides | Dropply Enterprises"
        description="Installation and care checklists for hardware and sanitaryware."
        path="/guides/setup"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Product Setup Guides", path: "/guides/setup" },
        ]}
      />
      <BlogPostingJsonLd
        headline="Product Setup, Installation & Care Guides"
        description="Field-tested installation steps for hinges, drawer channels, and brass plumbing fittings."
        path="/guides/setup"
        authorName="Vikram Mehta"
        authorRole="Technical Standards Lead"
        datePublished="2026-12-01"
      />

      <main className="mx-auto w-full max-w-page flex-1 px-4 py-10 md:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-12 font-semibold uppercase tracking-wide text-[var(--accent)]">
            <Wrench size={14} /> Installation &amp; Care
          </div>
          <h1 className="mt-2 text-title-sm font-semibold tracking-tight md:text-title">
            Product Setup &amp; Care Guides
          </h1>
          <p className="mt-2 text-body text-[var(--muted)]">
            Standardized field installation steps to maximize hardware cycle life and preserve warranty coverage.
          </p>

          <div className="mt-8 space-y-6">
            {GUIDES.map((g) => (
              <section key={g.title} className="rounded-[18px] border border-[var(--border)] bg-white p-6">
                <h2 className="text-lg font-semibold text-[var(--ink)]">{g.title}</h2>
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-14 text-[var(--muted)]">
                  {g.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </section>
            ))}
          </div>

          <div className="mt-8">
            <Link href="/warranty" className="text-14 font-semibold text-[var(--accent)] hover:underline">
              View Warranty Coverage Terms &rarr;
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
