import Link from "next/link";
import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BreadcrumbJsonLd, WebPageJsonLd } from "@/components/seo/json-ld";

export const metadata: Metadata = {
  title: "Warranty Coverage | Dropply Enterprises",
  description:
    "Manufacturer warranty coverage on architectural hardware, soft-close mechanisms, forged brass valves, and sanitaryware.",
};

const COVERAGE = [
  {
    category: "Hydraulic Hinges & Drawer Channels",
    period: "5-Year / 50,000-Cycle Replacement Warranty",
    details: "Covers hydraulic damper failure and ball-bearing raceway defects under rated load.",
  },
  {
    category: "Forged Brass Taps & Valves",
    period: "7-Year Cartridge & Body Warranty",
    details: "Covers ceramic disc cartridge leakage and casting defects on non-acid-damaged finishes.",
  },
  {
    category: "PVC Cisterns & Sanitaryware",
    period: "2-Year Manufacturer Warranty",
    details: "Covers syphon mechanism and flush valve seal defects.",
  },
];

export default function WarrantyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />
      <WebPageJsonLd
        title="Warranty Coverage | Dropply Enterprises"
        description="Manufacturer warranty terms for Dropply hardware and sanitaryware."
        path="/warranty"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Warranty Coverage", path: "/warranty" },
        ]}
      />

      <main className="mx-auto w-full max-w-page flex-1 px-4 py-10 md:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-12 font-semibold uppercase tracking-wide text-[var(--accent)]">
            <ShieldCheck size={14} /> Quality Assurance
          </div>
          <h1 className="mt-2 text-title-sm font-semibold tracking-tight md:text-title">
            Warranty Coverage
          </h1>
          <p className="mt-2 text-body text-[var(--muted)]">
            Every Dropply GST Tax Invoice serves as your official warranty proof from the date of dispatch.
          </p>

          <div className="mt-8 space-y-4">
            {COVERAGE.map((c) => (
              <div key={c.category} className="rounded-[16px] border border-[var(--border)] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-[var(--ink)]">{c.category}</h2>
                  <span className="rounded-full bg-[var(--accent-soft)] px-3 py-0.5 text-12 font-semibold text-[var(--accent)]">
                    {c.period}
                  </span>
                </div>
                <p className="mt-2 text-14 text-[var(--muted)]">{c.details}</p>
              </div>
            ))}
          </div>

          <div className="mt-8">
            <Link href="/contact" className="text-14 font-semibold text-[var(--accent)] hover:underline">
              File a Warranty Claim &rarr;
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
