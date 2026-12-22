import Link from "next/link";
import type { Metadata } from "next";
import { HelpCircle } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BreadcrumbJsonLd, FaqPageJsonLd, WebPageJsonLd } from "@/components/seo/json-ld";

export const metadata: Metadata = {
  title: "Frequently Asked Questions | Dropply Enterprises",
  description:
    "Answers on B2B GST invoicing, MOQ slabs, shipping rates, returns, warranty claims, and supplier onboarding.",
};

const FAQS = [
  {
    question: "Do I get a GST Tax Invoice for Input Tax Credit (ITC)?",
    answer:
      "Yes. Every B2B order generates a compliant GST tax invoice with HSN breakdown, CGST/SGST or IGST split, and your verified GSTIN.",
  },
  {
    question: "What is the Minimum Order Quantity (MOQ)?",
    answer:
      "Each product variant specifies its carton MOQ (typically 1–5 master packs). Volume slab discounts unlock automatically as you increase carton quantities.",
  },
  {
    question: "How long does shipping take from Yamuna Nagar?",
    answer:
      "Orders dispatch within 1–2 business days. North India deliveries typically arrive in 2–3 days, and pan-India deliveries in 4–6 business days.",
  },
  {
    question: "What is the returns and exchange window?",
    answer:
      "Unused items in original factory carton packaging can be returned or exchanged within 7 days of delivery for manufacturing defects or transit damage.",
  },
  {
    question: "How do I become a verified buyer or factory supplier?",
    answer:
      "Register via /become-buyer or /become-supplier with your GSTIN and firm details. Our team verifies accounts within 1 business day.",
  },
];

export default function FaqPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />
      <WebPageJsonLd
        title="Frequently Asked Questions | Dropply Enterprises"
        description="Common questions on Dropply B2B wholesale ordering, GST, shipping, and returns."
        path="/faq"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "FAQs", path: "/faq" },
        ]}
      />
      <FaqPageJsonLd faqs={FAQS} />

      <main className="mx-auto w-full max-w-page flex-1 px-4 py-10 md:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-12 font-semibold uppercase tracking-wide text-[var(--accent)]">
            <HelpCircle size={14} /> Help Center
          </div>
          <h1 className="mt-2 text-title-sm font-semibold tracking-tight md:text-title">
            Frequently Asked Questions
          </h1>
          <p className="mt-2 text-body text-[var(--muted)]">
            Quick answers on B2B ordering, GST billing, delivery SLAs, and returns.
          </p>

          <div className="mt-8 divide-y divide-[var(--border)] rounded-[18px] border border-[var(--border)] bg-white px-6">
            {FAQS.map((f) => (
              <div key={f.question} className="py-5">
                <h2 className="text-base font-semibold text-[var(--ink)]">{f.question}</h2>
                <p className="mt-2 text-14 leading-relaxed text-[var(--muted)]">{f.answer}</p>
              </div>
            ))}
          </div>

          <div className="mt-8">
            <Link href="/contact" className="text-14 font-semibold text-[var(--accent)] hover:underline">
              Still have a question? Contact Support &rarr;
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
