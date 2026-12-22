import Link from "next/link";
import type { Metadata } from "next";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BreadcrumbJsonLd, WebPageJsonLd } from "@/components/seo/json-ld";

export const metadata: Metadata = {
  title: "Cookie Policy | Dropply Enterprises",
  description:
    "How Dropply Enterprises uses essential session, cart, theme, and optional analytics cookies.",
};

export default function CookiePolicyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface)] text-[var(--ink)]">
      <Navbar />
      <WebPageJsonLd
        title="Cookie Policy | Dropply Enterprises"
        description="Cookie and local storage practices on dropply.in."
        path="/cookies"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Cookie Policy", path: "/cookies" },
        ]}
      />

      <main className="mx-auto w-full max-w-page flex-1 px-4 py-12 md:px-6 lg:px-8">
        <article className="mx-auto max-w-3xl space-y-6">
          <h1 className="text-title-sm font-semibold tracking-tight md:text-title">
            Cookie Policy
          </h1>
          <p className="text-14 leading-relaxed text-[var(--muted)]">
            Dropply Enterprises uses strictly necessary cookies and browser storage to operate authentication, B2B cart persistence, and display preferences on dropply.in.
          </p>

          <section className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)] p-5">
            <h2 className="text-base font-semibold text-[var(--ink)]">1. Essential Authentication &amp; Session Cookies</h2>
            <p className="mt-2 text-14 text-[var(--muted)]">
              HTTP-only JWT access and refresh cookies keep your Buyer, Supplier, or Admin session secure and prevent unauthorized access. These are required for portal login and checkout.
            </p>
          </section>

          <section className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)] p-5">
            <h2 className="text-base font-semibold text-[var(--ink)]">2. Preference Storage</h2>
            <p className="mt-2 text-14 text-[var(--muted)]">
              Local storage (`dropply-theme`) remembers your light or dark mode preference across visits.
            </p>
          </section>

          <section className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)] p-5">
            <h2 className="text-base font-semibold text-[var(--ink)]">3. Analytics (When Enabled)</h2>
            <p className="mt-2 text-14 text-[var(--muted)]">
              When Google Analytics 4 is configured via environment settings, aggregated page-view and conversion events are measured without storing sensitive payment or credential data.
            </p>
          </section>

          <p className="text-13 text-[var(--muted)]">
            See also our{" "}
            <Link href="/privacy" className="text-[var(--accent)] hover:underline">Privacy Policy</Link>{" "}
            and{" "}
            <Link href="/terms" className="text-[var(--accent)] hover:underline">Terms of Service</Link>.
          </p>
        </article>
      </main>
      <Footer />
    </div>
  );
}
