"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import {
  ArrowUp,
  ChevronDown,
  FileCheck2,
  Layers,
  Mail,
  ShieldCheck,
  Star,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { CheckmarkDraw, NumberOdometer, RevealSection } from "@/components/motion/creative-effects";
import { SPRING_SNAPPY, SPRING_SMOOTH } from "@/lib/motion";

export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed inset-x-0 top-0 z-[9995] h-[2.5px] origin-left bg-[var(--accent)] pointer-events-none"
    />
  );
}

export function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 480);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          initial={{ opacity: 0, scale: 0.85, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: 12 }}
          transition={SPRING_SNAPPY}
          aria-label="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-16 right-4 z-40 grid h-11 w-11 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] shadow-sm transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] md:bottom-6 md:right-6"
        >
          <ArrowUp size={18} />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

export function BentoTrustSection({
  categoryCount,
  productCount,
}: {
  categoryCount: number;
  productCount: number;
}) {
  return (
    <section className="w-full border-y border-[var(--border-soft)] bg-[var(--surface-alt)] py-16 px-4 md:px-6 lg:px-8">
      <div className="mx-auto max-w-page">
        <RevealSection className="mb-10 max-w-2xl">
          <p className="font-mono text-12 font-semibold uppercase tracking-widest text-[var(--accent)]">
            Why Choose Dropply
          </p>
          <h2 className="mt-2 text-[clamp(26px,4vw,38px)] font-semibold tracking-tight text-[var(--ink)]">
            Built for Indian hardware counters &amp; contractors.
          </h2>
        </RevealSection>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
          <RevealSection className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-6 md:col-span-3">
            <Truck size={22} className="text-[var(--accent)]" />
            <div className="mt-4 tnum text-3xl font-semibold text-[var(--ink)]">
              <NumberOdometer value={1} suffix="–2 Days" />
            </div>
            <h3 className="mt-1 text-17 font-semibold text-[var(--ink)]">
              Yamuna Nagar Hub Dispatch
            </h3>
            <p className="mt-1.5 text-14 text-[var(--muted)]">
              Direct warehouse dispatch from Yamuna Nagar (135001) via Shiprocket &amp; Delhivery with live AWB tracking.
            </p>
          </RevealSection>

          <RevealSection delay={0.05} className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-6 md:col-span-3">
            <FileCheck2 size={22} className="text-[var(--accent)]" />
            <div className="mt-4 tnum text-3xl font-semibold text-[var(--ink)]">
              <NumberOdometer value={100} suffix="%" />
            </div>
            <h3 className="mt-1 text-17 font-semibold text-[var(--ink)]">
              GST Input Tax Credit Ready
            </h3>
            <p className="mt-1.5 text-14 text-[var(--muted)]">
              Instant CGST/SGST (Haryana 06) and IGST tax invoices generated on every verified B2B order.
            </p>
          </RevealSection>

          <RevealSection delay={0.1} className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-6 md:col-span-2">
            <Layers size={20} className="text-[var(--accent)]" />
            <div className="mt-3 tnum text-2xl font-semibold text-[var(--ink)]">
              <NumberOdometer value={categoryCount || 5} suffix=" HSN" />
            </div>
            <h3 className="mt-1 text-15 font-semibold text-[var(--ink)]">Core Categories</h3>
            <p className="mt-1 text-13 text-[var(--muted)]">
              Hardware, fasteners, plywood, sanitaryware &amp; brass plumbing.
            </p>
          </RevealSection>

          <RevealSection delay={0.15} className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-6 md:col-span-2">
            <ShieldCheck size={20} className="text-[var(--accent)]" />
            <div className="mt-3 tnum text-2xl font-semibold text-[var(--ink)]">
              <NumberOdometer value={productCount} suffix="+ SKUs" />
            </div>
            <h3 className="mt-1 text-15 font-semibold text-[var(--ink)]">Factory-Direct Catalog</h3>
            <p className="mt-1 text-13 text-[var(--muted)]">
              Box-packed MOQs with live volume slab discounts.
            </p>
          </RevealSection>

          <RevealSection delay={0.2} className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-6 md:col-span-2">
            <ShieldCheck size={20} className="text-[var(--accent)]" />
            <div className="mt-3 tnum text-2xl font-semibold text-[var(--ink)]">
              Zero Fee
            </div>
            <h3 className="mt-1 text-15 font-semibold text-[var(--ink)]">Direct Manual UPI</h3>
            <p className="mt-1 text-13 text-[var(--muted)]">
              Zero gateway surcharges with verified UTR settlement.
            </p>
          </RevealSection>
        </div>
      </div>
    </section>
  );
}

export interface ApprovedReviewItem {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  verifiedPurchase: boolean;
  userName: string;
  productName: string;
  productSlug: string;
}

export function VerifiedReviewsSection({ reviews }: { reviews: ApprovedReviewItem[] }) {
  return (
    <section className="w-full bg-[var(--surface)] py-16 px-4 md:px-6 lg:px-8">
      <div className="mx-auto max-w-page">
        <RevealSection className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-12 font-semibold uppercase tracking-widest text-[var(--accent)]">
              Verified Buyers
            </p>
            <h2 className="mt-2 text-[clamp(26px,4vw,36px)] font-semibold tracking-tight text-[var(--ink)]">
              Real Trade Feedback
            </h2>
          </div>
          <Link href="/products" className="text-14 font-semibold text-[var(--accent)] hover:underline">
            Browse reviewed SKUs &rsaquo;
          </Link>
        </RevealSection>

        {reviews.length === 0 ? (
          <div className="rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)] p-8 text-center">
            <p className="text-15 font-medium text-[var(--ink)]">
              Verified buyer reviews appear here as completed orders are rated.
            </p>
            <p className="mt-1 text-13 text-[var(--muted)]">
              Every review on Dropply is tied to an authentic delivered wholesale order.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="flex flex-col justify-between rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)] p-6"
              >
                <div>
                  <div className="flex items-center gap-1 text-amber-400">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} size={14} className="fill-current" />
                    ))}
                  </div>
                  {rev.title && (
                    <h3 className="mt-3 text-15 font-semibold text-[var(--ink)]">{rev.title}</h3>
                  )}
                  <p className="mt-2 text-14 leading-relaxed text-[var(--muted)]">{rev.body}</p>
                </div>
                <div className="mt-5 border-t border-[var(--border)] pt-3 text-12">
                  <div className="font-semibold text-[var(--ink)]">{rev.userName}</div>
                  <Link
                    href={`/products/${rev.productSlug}`}
                    className="text-[var(--accent)] hover:underline"
                  >
                    {rev.productName}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

const HOMEPAGE_FAQS = [
  {
    q: "How do I get GST Input Tax Credit (ITC) on wholesale orders?",
    a: "Every B2B order generates a compliant GST tax invoice with HSN breakdown, CGST/SGST (Haryana 06) or IGST split, and your verified GSTIN.",
  },
  {
    q: "What are carton MOQs and volume slab tiers?",
    a: "Each SKU displays its master-pack MOQ (typically 1–5 cartons). Increasing carton quantity automatically unlocks lower per-box slab pricing.",
  },
  {
    q: "How fast are shipments dispatched from Yamuna Nagar?",
    a: "Verified orders dispatch within 1–2 business days via Shiprocket & Delhivery with live AWB milestone tracking.",
  },
  {
    q: "What is the returns & warranty policy?",
    a: "Unused items in original factory packaging have a 7-day return/exchange window for transit damage or defects, backed by manufacturer warranty.",
  },
  {
    q: "Do I need a verified mobile number to use Google Sign-In?",
    a: "Yes. After signing in with Google, new or unverified accounts complete a quick 6-digit SMS OTP check so order alerts and GST billing stay secure.",
  },
];

export function HomepageFaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="w-full bg-[var(--surface-alt)] py-16 px-4 md:px-6 lg:px-8">
      <div className="mx-auto max-w-page">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="font-mono text-12 font-semibold uppercase tracking-widest text-[var(--accent)]">
              Common Questions
            </p>
            <h2 className="mt-2 text-[clamp(26px,4vw,36px)] font-semibold tracking-tight text-[var(--ink)]">
              Wholesale Ordering FAQs
            </h2>
            <p className="mt-3 text-14 text-[var(--muted)]">
              Clear answers on GST billing, carton MOQs, dispatch SLAs, and returns.
            </p>
            <Link
              href="/faq"
              className="mt-4 inline-block text-14 font-semibold text-[var(--accent)] hover:underline"
            >
              View all FAQs &rsaquo;
            </Link>
          </div>

          <div className="divide-y divide-[var(--border)] rounded-[18px] border border-[var(--border)] bg-[var(--surface)] px-6 lg:col-span-8">
            {HOMEPAGE_FAQS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 py-1 text-left text-15 font-semibold text-[var(--ink)]"
                  >
                    <span>{item.q}</span>
                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={SPRING_SNAPPY}
                      className="shrink-0 text-[var(--muted)]"
                    >
                      <ChevronDown size={18} />
                    </motion.span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={SPRING_SMOOTH}
                        className="pt-2 text-14 leading-relaxed text-[var(--muted)]"
                      >
                        {item.a}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export function PriceSheetNewsletter() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Catalog Subscriber",
          email: email.trim(),
          phone: "0000000000",
          subject: "newsletter",
          message: "Requested updated wholesale price sheet & new SKU alerts.",
        }),
      });
      if (!res.ok) {
        toast.error("Could not subscribe", "Please enter a valid email address.");
        return;
      }
      setDone(true);
      toast.success("Subscribed", "We will send updated wholesale price sheets to your inbox.");
    } catch {
      toast.error("Network error", "Please try again shortly.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="w-full bg-[var(--surface)] py-14 px-4 md:px-6 lg:px-8">
      <div className="mx-auto max-w-page rounded-[20px] border border-[var(--border)] bg-[var(--surface-alt)] p-7 md:p-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 font-mono text-12 font-semibold uppercase tracking-wider text-[var(--accent)]">
              <Mail size={14} /> Trade Price Sheets
            </div>
            <h2 className="mt-2 text-2xl font-semibold text-[var(--ink)]">
              Get monthly carton price sheets &amp; new SKU drops.
            </h2>
            <p className="mt-1.5 text-14 text-[var(--muted)]">
              Zero spam—only updated slab rates for hardware, plywood fittings, and sanitaryware.
            </p>
          </div>

          {done ? (
            <div className="flex items-center gap-3">
              <CheckmarkDraw className="h-10 w-10" />
              <span className="text-14 font-semibold text-[var(--ink)]">
                You&apos;re subscribed ({email})
              </span>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="flex w-full max-w-md flex-col gap-2.5 sm:flex-row">
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.in"
                className="flex-1"
              />
              <Button type="submit" variant="primary" size="md" loading={loading}>
                Subscribe
              </Button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
