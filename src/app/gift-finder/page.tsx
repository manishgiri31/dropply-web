"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Gift, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BreadcrumbJsonLd, WebPageJsonLd } from "@/components/seo/json-ld";

const RECOMMENDATIONS: Record<
  string,
  { title: string; summary: string; href: string; cta: string }
> = {
  contractor: {
    title: "Site Contractor Starter Kit",
    summary: "Drywall screws, anchor fasteners, and heavy-duty mortise hardware packed for daily site handoffs.",
    href: "/bundles",
    cta: "View Contractor Bundles",
  },
  carpenter: {
    title: "Carpenter & Modular Kitchen Gift Box",
    summary: "Precision soft-close hinges, telescopic drawer channels, and brass cabinet handles.",
    href: "/products?category=architectural-furniture-hardware",
    cta: "Explore Hardware Kits",
  },
  dealer: {
    title: "Trade Dealer Display & Sample Kit",
    summary: "Curated multi-finish sample pack of taps, angle valves, and architectural handles for showroom counters.",
    href: "/brands",
    cta: "Browse Brand Showcases",
  },
};

export default function GiftFinderPage() {
  const [recipient, setRecipient] = useState<"contractor" | "carpenter" | "dealer">("carpenter");
  const [budget, setBudget] = useState("₹5,000 – ₹15,000");
  const rec = RECOMMENDATIONS[recipient];

  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />
      <WebPageJsonLd
        title="Trade Kit & Gift Finder | Dropply Enterprises"
        description="Find curated hardware toolkits and dealer sample packs by recipient and budget."
        path="/gift-finder"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Gift & Kit Finder", path: "/gift-finder" },
        ]}
      />

      <main className="mx-auto w-full max-w-page flex-1 px-4 py-10 md:px-6 lg:px-8">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-12 font-semibold uppercase tracking-wide text-[var(--accent)]">
            <Gift size={14} /> Interactive Selector
          </div>
          <h1 className="mt-2 text-title-sm font-semibold tracking-tight md:text-title">
            Trade Kit &amp; Gift Finder
          </h1>
          <p className="mt-2 text-body text-[var(--muted)]">
            Select a recipient profile and budget tier to get a matched hardware kit or sample pack recommendation.
          </p>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <div className="space-y-6 rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)] p-6">
            <div>
              <div className="text-13 font-semibold text-[var(--ink)]">1. Who is this kit for?</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {[
                  { key: "carpenter", label: "Carpenter / Joiner" },
                  { key: "contractor", label: "Site Contractor" },
                  { key: "dealer", label: "Showroom / Dealer" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setRecipient(opt.key as "contractor" | "carpenter" | "dealer")}
                    className={`rounded-full px-4 py-2 text-13 font-medium transition-colors ${
                      recipient === opt.key
                        ? "bg-[var(--ink)] text-white"
                        : "border border-[var(--border)] bg-white text-[var(--ink)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-13 font-semibold text-[var(--ink)]">2. Target Budget (Ex-GST)</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {["Under ₹5,000", "₹5,000 – ₹15,000", "₹15,000+"].map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBudget(b)}
                    className={`rounded-full px-4 py-2 text-13 font-medium transition-colors ${
                      budget === b
                        ? "bg-[var(--accent)] text-white"
                        : "border border-[var(--border)] bg-white text-[var(--ink)]"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-[18px] border border-[var(--border)] bg-white p-6">
            <div>
              <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-12 font-semibold text-[var(--accent)]">
                Recommended Match · {budget}
              </span>
              <h2 className="mt-4 text-xl font-semibold text-[var(--ink)]">{rec.title}</h2>
              <p className="mt-2 text-14 leading-relaxed text-[var(--muted)]">{rec.summary}</p>
            </div>
            <Link
              href={rec.href}
              className="mt-6 inline-flex items-center gap-2 text-14 font-semibold text-[var(--accent)] hover:underline"
            >
              {rec.cta} <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
