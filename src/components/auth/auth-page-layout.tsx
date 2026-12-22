import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DropplyLogo } from "@/components/brand/dropply-logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { SpotlightReveal } from "@/components/motion/creative-effects";

interface AuthPageLayoutProps {
  children: React.ReactNode;
  heading?: string;
  points?: { title: string; body: string }[];
  maxWidthClass?: string;
}

const DEFAULT_POINTS = [
  {
    title: "Volume slab pricing & box MOQ",
    body: "Live 1–4, 5–19, and 20+ box wholesale tiers on hardware, plywood & sanitaryware.",
  },
  {
    title: "Haryana (06) & IGST Tax Invoices",
    body: "Paise-accurate CGST/SGST and IGST invoices issued by Dropply Enterprises.",
  },
  {
    title: "Zero-inventory Shiprocket dispatch",
    body: "Direct factory-to-retailer fulfillment with AWB tracking and 20% advance mode.",
  },
];

export function AuthPageLayout({
  children,
  heading = "Wholesale hardware, slabs and GST billing. One platform.",
  points = DEFAULT_POINTS,
  maxWidthClass = "max-w-[440px]",
}: AuthPageLayoutProps) {
  return (
    <div className="mx-seller min-h-screen bg-[var(--paper)] lg:grid lg:grid-cols-[minmax(380px,5fr)_7fr]">
      <aside className="relative hidden border-r border-[var(--line)] bg-[var(--card)] lg:block">
        <div
          className="bp-grid pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
          aria-hidden
        />
        <div className="sticky top-0 flex h-screen flex-col justify-between p-12 xl:p-14">
          <Link href="/" className="flex w-fit items-center">
            <DropplyLogo size="lg" />
          </Link>

          <div className="max-w-[420px]">
            <p className="mb-4 font-mono text-12 uppercase tracking-[0.14em] text-[var(--muted)]">
              DROPPLY ENTERPRISES · YAMUNANAGAR (06)
            </p>
            <h2 className="font-display text-[32px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--ink)] [text-wrap:balance] xl:text-40">
              {heading}
            </h2>
            <ol className="mt-10 border-t border-[var(--line)]">
              {points.map((p, i) => (
                <li
                  key={p.title}
                  className="grid grid-cols-[28px_1fr] gap-x-3 border-b border-[var(--line)] py-4"
                >
                  <span className="pt-0.5 font-mono text-12 text-mx-red">
                    0{i + 1}
                  </span>
                  <div>
                    <p className="text-[15px] font-semibold text-[var(--ink)]">
                      {p.title}
                    </p>
                    <p className="mt-0.5 text-14 text-[var(--muted)]">
                      {p.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <p className="text-12 text-[var(--muted)]">
            &copy; {new Date().getFullYear()} Dropply Enterprises
            <span className="mx-2 text-[var(--line)]" aria-hidden>
              |
            </span>
            GSTIN: 06ELJPG1958P1Z5
          </p>
        </div>
      </aside>

      <SpotlightReveal className="flex min-h-screen flex-col">
        <header className="flex items-center justify-between px-5 py-5 sm:px-8 lg:px-12 lg:py-7">
          <Link href="/" className="flex items-center lg:hidden">
            <DropplyLogo size="md" />
          </Link>
          <div className="ml-auto flex items-center gap-3">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-14 text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
            >
              <ArrowLeft size={14} aria-hidden /> Back to catalog
            </Link>
          </div>
        </header>
        <div className="flex flex-1 items-start justify-center px-5 pb-16 pt-4 sm:px-8 lg:items-center lg:pt-0">
          <div className={`w-full animate-slide-up ${maxWidthClass}`}>{children}</div>
        </div>
      </SpotlightReveal>
    </div>
  );
}
