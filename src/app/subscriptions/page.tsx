import Link from "next/link";
import type { Metadata } from "next";
import { Repeat, CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BreadcrumbJsonLd, WebPageJsonLd } from "@/components/seo/json-ld";

export const metadata: Metadata = {
  title: "B2B Restock Subscriptions | Dropply Enterprises",
  description:
    "Scheduled monthly and bi-weekly replenishment plans for hardware retailers, contractors, and OEM workshops.",
};

const PLANS = [
  {
    name: "Monthly Retailer Restock",
    cadence: "Every 30 days",
    discount: "Extra 4% Slab Lock",
    features: [
      "Locked pricing on screws, hinges & fast-moving SKUs",
      "Consolidated single GST invoice per dispatch",
      "Pause, skip, or adjust carton quantities anytime",
    ],
  },
  {
    name: "Bi-Weekly Contractor Supply",
    cadence: "Every 14 days",
    discount: "Priority Yamunanagar Dispatch",
    features: [
      "Scheduled site delivery to active project pincodes",
      "Dedicated account desk & WhatsApp dispatch alerts",
      "Zero stock-out buffer for ongoing interior fit-outs",
    ],
  },
];

export default function SubscriptionsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />
      <WebPageJsonLd
        title="B2B Restock Subscriptions | Dropply Enterprises"
        description="Automated B2B replenishment plans for hardware and building materials."
        path="/subscriptions"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Subscriptions", path: "/subscriptions" },
        ]}
      />

      <main className="mx-auto w-full max-w-page flex-1 px-4 py-10 md:px-6 lg:px-8">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-12 font-semibold uppercase tracking-wide text-[var(--accent)]">
            <Repeat size={14} /> Auto-Replenishment
          </div>
          <h1 className="mt-2 text-title-sm font-semibold tracking-tight md:text-title">
            B2B Restock Subscriptions
          </h1>
          <p className="mt-3 text-body text-[var(--muted)]">
            Lock in volume slab rates and automate recurring carton dispatches for fast-moving hardware and fasteners.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className="flex flex-col justify-between rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)] p-7"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-12 font-semibold uppercase tracking-wide text-[var(--muted)]">
                    {plan.cadence}
                  </span>
                  <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-12 font-semibold text-[var(--accent)]">
                    {plan.discount}
                  </span>
                </div>
                <h2 className="mt-3 text-xl font-semibold text-[var(--ink)]">{plan.name}</h2>
                <ul className="mt-5 space-y-3 text-14 text-[var(--muted)]">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/contact?subject=subscription"
                className="mt-7 inline-flex items-center justify-center rounded-full bg-[var(--ink)] px-5 py-2.5 text-13 font-semibold text-white transition-colors hover:bg-[var(--accent)]"
              >
                Request Subscription Setup
              </Link>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
