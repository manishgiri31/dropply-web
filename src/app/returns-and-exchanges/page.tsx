import Link from "next/link";
import type { Metadata } from "next";
import { RotateCcw, CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import {
  BreadcrumbJsonLd,
  JsonLd,
  WebPageJsonLd,
  buildReturnPolicySchema,
} from "@/components/seo/json-ld";

export const metadata: Metadata = {
  title: "Returns & Exchanges | Dropply Enterprises",
  description:
    "7-day return and exchange window for transit-damaged, defective, or mismatched wholesale hardware cartons.",
};

export default function ReturnsAndExchangesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />
      <WebPageJsonLd
        title="Returns & Exchanges | Dropply Enterprises"
        description="7-day B2B return and exchange policy."
        path="/returns-and-exchanges"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Returns & Exchanges", path: "/returns-and-exchanges" },
        ]}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          ...buildReturnPolicySchema(),
        }}
      />

      <main className="mx-auto w-full max-w-page flex-1 px-4 py-10 md:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-12 font-semibold uppercase tracking-wide text-[var(--accent)]">
            <RotateCcw size={14} /> 7-Day Window
          </div>
          <h1 className="mt-2 text-title-sm font-semibold tracking-tight md:text-title">
            Returns &amp; Exchanges
          </h1>
          <p className="mt-2 text-body text-[var(--muted)]">
            Transparent B2B return &amp; exchange coverage for damaged cartons, manufacturing defects, or wrong SKU dispatches.
          </p>

          <div className="mt-8 space-y-4 rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)] p-6 text-14 text-[var(--muted)]">
            {[
              "7-day return/exchange window from the date of delivery.",
              "Items must remain unused in original factory carton packaging with batch labels intact.",
              "Report transit damage within 48 hours with unboxing photos for zero-cost replacement.",
              "Pre-ship and post-ship order cancellation terms are detailed in our Cancellation Policy.",
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                <span>{item}</span>
              </div>
            ))}
          </div>

          <div className="mt-8 flex gap-6 text-14 font-semibold">
            <Link href="/cancellation-policy" className="text-[var(--accent)] hover:underline">
              Cancellation Policy &rarr;
            </Link>
            <Link href="/warranty" className="text-[var(--accent)] hover:underline">
              Warranty Coverage &rarr;
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
