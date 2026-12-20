import Link from "next/link";
import { DropplyLogo } from "@/components/brand/dropply-logo";

interface AuthShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/**
 * Centered single-column Auth Shell per DESIGN.md:
 * - Clean #f5f5f7 canvas, flat white max-w-[420px] card, crisp 1px hairline border.
 * - Zero gradients, zero glassmorphism, zero shadows.
 */
export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--surface-alt)] px-4 py-12 text-[var(--ink)]">
      <Link
        href="/"
        className="mb-8 rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--focus-ring)]"
      >
        <DropplyLogo size="md" />
      </Link>

      <main className="w-full max-w-[420px] rounded-[18px] border border-[var(--border)] bg-white p-7 sm:p-8">
        <div className="mb-6 text-center">
          <h1 className="text-[28px] font-semibold leading-[1.14] tracking-[-0.015em] text-[var(--ink)]">
            {title}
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
      </main>

      <p className="mt-8 text-12 text-[var(--ink-muted)]">
        &copy; {new Date().getFullYear()} Dropply Enterprises · Yamuna Nagar, Haryana
      </p>
    </div>
  );
}
