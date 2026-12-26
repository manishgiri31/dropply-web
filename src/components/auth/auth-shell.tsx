"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, Layers, Truck } from "lucide-react";
import { motion } from "motion/react";
import { DropplyLogo } from "@/components/brand/dropply-logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { SpotlightReveal, TextDecode } from "@/components/motion/creative-effects";

interface AuthShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  loading?: boolean;
}

const HIGHLIGHTS = [
  {
    icon: Layers,
    eyebrow: "VOLUME SLABS",
    title: "Live Carton Tier Pricing",
    body: "Unlock automatic 1–4, 5–19, and 20+ box discounts across architectural hardware and sanitaryware.",
  },
  {
    icon: ShieldCheck,
    eyebrow: "GST READY",
    title: "100% Input Tax Credit",
    body: "Paise-accurate CGST/SGST (Haryana 06) and IGST tax invoices generated on every order.",
  },
  {
    icon: Truck,
    eyebrow: "PAN-INDIA DISPATCH",
    title: "Shiprocket & Delhivery AWB",
    body: "Direct factory-to-site fulfillment from Yamuna Nagar with real-time tracking milestones.",
  },
];

/**
 * Split-screen Auth Shell with cursor spotlight, subtle liquid gradient orbs,
 * TextDecode headline, staggered entrance, and Dark Mode Wipe toggle.
 */
export function AuthShell({ title, subtitle, children, footer, loading = false }: AuthShellProps) {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIdx((i) => (i + 1) % HIGHLIGHTS.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  const active = HIGHLIGHTS[activeIdx];
  const ActiveIcon = active.icon;

  return (
    <div className="min-h-screen bg-[var(--surface-alt)] text-[var(--ink)] lg:grid lg:grid-cols-2">
      {/* Left Visual Panel (Desktop) */}
      <aside className="relative hidden overflow-hidden border-r border-[var(--border)] bg-[var(--surface)] lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        {/* Subtle animated liquid gradient orbs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[var(--accent)]/10 blur-3xl transition-transform duration-1000"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-sky-400/10 blur-3xl transition-transform duration-1000"
        />

        <div className="relative z-10 flex items-center justify-between">
          <Link
            href="/"
            className="rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--focus-ring)]"
          >
            <DropplyLogo size="md" />
          </Link>
          <span className="rounded-full border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-1 font-mono text-11 font-semibold uppercase tracking-wider text-[var(--muted)]">
            B2B Trade Portal
          </span>
        </div>

        <div className="relative z-10 my-auto max-w-md space-y-8">
          <div>
            <p className="font-mono text-12 font-semibold uppercase tracking-widest text-[var(--accent)]">
              Dropply Enterprises · Haryana 06
            </p>
            <h2 className="mt-3 text-[34px] font-semibold leading-[1.12] tracking-tight text-[var(--ink)]">
              Factory-direct wholesale, engineered for speed.
            </h2>
          </div>

          <div className="rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)]/80 p-6 backdrop-blur-sm transition-all duration-300">
            <div className="flex items-center gap-2 font-mono text-11 font-semibold uppercase tracking-wider text-[var(--accent)]">
              <ActiveIcon size={14} />
              <span>{active.eyebrow}</span>
            </div>
            <h3 className="mt-2.5 text-lg font-semibold text-[var(--ink)]">
              {active.title}
            </h3>
            <p className="mt-1.5 text-14 leading-relaxed text-[var(--muted)]">
              {active.body}
            </p>
            <div className="mt-4 flex gap-1.5">
              {HIGHLIGHTS.map((h, i) => (
                <button
                  key={h.eyebrow}
                  type="button"
                  aria-label={`Highlight ${i + 1}`}
                  onClick={() => setActiveIdx(i)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === activeIdx
                      ? "w-6 bg-[var(--accent)]"
                      : "w-2 bg-[var(--border-strong)] hover:bg-[var(--muted)]"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        <p className="relative z-10 text-12 text-[var(--muted)]">
          &copy; {new Date().getFullYear()} Dropply Enterprises · Yamuna Nagar, Haryana
        </p>
      </aside>

      {/* Right Form Panel */}
      <SpotlightReveal className="flex min-h-screen flex-col justify-between bg-[var(--surface-alt)] px-4 py-6 sm:px-8 lg:px-12">
        <header className="relative z-10 flex items-center justify-between">
          <div className="lg:hidden">
            <Link href="/" className="rounded-xs">
              <DropplyLogo size="sm" />
            </Link>
          </div>
          <Link
            href="/"
            className="hidden items-center gap-1.5 text-13 font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)] lg:inline-flex"
          >
            <ArrowLeft size={14} /> Back to catalog
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
          </div>
        </header>

        <main className="relative z-10 mx-auto my-auto w-full max-w-[440px] py-8 animate-slide-up">
          <div className="relative overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--surface)]/95 p-7 backdrop-blur-md sm:p-8">
            {loading && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[3.5px] overflow-hidden bg-[var(--accent-soft)]"
              >
                <motion.div
                  initial={{ x: "-100%" }}
                  animate={{ x: "200%" }}
                  transition={{
                    repeat: Infinity,
                    duration: 1.15,
                    ease: [0.4, 0, 0.2, 1],
                  }}
                  className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-[var(--accent)] to-[var(--accent-on-dark)]"
                />
              </div>
            )}
            <div className="mb-6 text-center">
              <h1 className="text-[28px] font-semibold leading-[1.14] tracking-[-0.015em] text-[var(--ink)]">
                <TextDecode text={title} />
              </h1>
              {subtitle && (
                <p className="mt-2 text-14 leading-[1.43] text-[var(--muted)]">
                  {subtitle}
                </p>
              )}
            </div>

            {children}

            {footer && (
              <div className="mt-6 border-t border-[var(--border-soft)] pt-5 text-center text-14 text-[var(--muted)]">
                {footer}
              </div>
            )}
          </div>
        </main>

        <p className="relative z-10 text-center text-12 text-[var(--ink-muted)] lg:hidden">
          &copy; {new Date().getFullYear()} Dropply Enterprises · Yamuna Nagar, Haryana
        </p>
      </SpotlightReveal>
    </div>
  );
}
