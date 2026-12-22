import Link from "next/link";
import type { Metadata } from "next";
import { BookOpen, CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BlogPostingJsonLd, BreadcrumbJsonLd, WebPageJsonLd } from "@/components/seo/json-ld";

export const metadata: Metadata = {
  title: "B2B Buying Guides | Dropply Enterprises",
  description:
    "How to select hardware grades, compare carton MOQs, and maximize GST input credit on bulk orders.",
};

export default function BuyingGuidesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />
      <WebPageJsonLd
        title="B2B Buying Guides | Dropply Enterprises"
        description="Procurement checklists for architectural hardware, plywood, fasteners, and sanitaryware."
        path="/guides/buying"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Buying Guides", path: "/guides/buying" },
        ]}
      />
      <BlogPostingJsonLd
        headline="How to Source Wholesale Hardware & Sanitaryware by Carton Slab"
        description="Practical procurement guide covering MOQ slabs, HSN GST rates, and SS 304 vs zinc-alloy durability."
        path="/guides/buying"
        authorName="Rajesh Sharma"
        authorRole="Head of Procurement, Dropply Enterprises"
        datePublished="2026-12-01"
      />

      <main className="mx-auto w-full max-w-page flex-1 px-4 py-10 md:px-6 lg:px-8">
        <article className="mx-auto max-w-3xl">
          <div className="flex items-center gap-2 text-12 font-semibold uppercase tracking-wide text-[var(--accent)]">
            <BookOpen size={14} /> Procurement Guide
          </div>
          <h1 className="mt-2 text-title-sm font-semibold tracking-tight md:text-title">
            B2B Hardware &amp; Sanitaryware Buying Guide
          </h1>
          <p className="mt-2 text-13 text-[var(--muted)]">
            By <span className="font-medium text-[var(--ink)]">Rajesh Sharma</span> · Head of Procurement
          </p>

          <div className="mt-8 space-y-6 text-15 leading-relaxed text-[var(--muted)]">
            <section className="rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)] p-6">
              <h2 className="text-lg font-semibold text-[var(--ink)]">1. Match Material Grade to Environment</h2>
              <ul className="mt-3 space-y-2 text-14">
                <li className="flex items-start gap-2">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                  <span><strong>Coastal &amp; Wet Zones:</strong> Specify SS 304 hinges, forged brass valves, and IS:710 BWP marine plywood.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                  <span><strong>Dry Interior Cabinetry:</strong> Cold-rolled steel (CRCA) nickel-plated soft-close hinges offer optimal cost-to-cycle life.</span>
                </li>
              </ul>
            </section>

            <section className="rounded-[18px] border border-[var(--border)] bg-white p-6">
              <h2 className="text-lg font-semibold text-[var(--ink)]">2. Optimize Carton Slab Pricing</h2>
              <p className="mt-2 text-14">
                Every SKU on Dropply lists tiered volume slabs (e.g. 1–4 cartons, 5–19 cartons, 20+ cartons). Stepping up to the next slab tier often reduces per-piece landed cost by 6%–15% while qualifying for consolidated freight.
              </p>
            </section>
          </div>

          <div className="mt-8 flex flex-wrap gap-4 text-14 font-semibold">
            <Link href="/guides/size-and-fit" className="text-[var(--accent)] hover:underline">
              Size &amp; Fit Guide &rarr;
            </Link>
            <Link href="/guides/compatibility" className="text-[var(--accent)] hover:underline">
              Compatibility Guide &rarr;
            </Link>
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
}
