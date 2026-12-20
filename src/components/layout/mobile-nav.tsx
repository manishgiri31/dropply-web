"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { X, ShoppingBag, User, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DropplyLogo } from "@/components/brand/dropply-logo";

export interface NavCategoryLink {
  label: string;
  href: string;
}

interface MobileNavProps {
  open: boolean;
  onClose: () => void;
  returnFocusRef: React.RefObject<HTMLButtonElement | null>;
  links: NavCategoryLink[];
  userRole?: string | null;
  accountHref: string;
  accountLabel: string;
  cartCount: number;
  onOpenCart: () => void;
}

/**
 * Smooth slide-in MobileNav drawer.
 * Strictly flat surface, 1px hairline border, solid scrim (zero blur/shadow).
 */
export function MobileNav({
  open,
  onClose,
  returnFocusRef,
  links,
  userRole,
  accountHref,
  accountLabel,
  cartCount,
  onOpenCart,
}: MobileNavProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        returnFocusRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const frame = requestAnimationFrame(() => closeBtnRef.current?.focus());
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose, returnFocusRef]);

  return (
    <div
      id="mobile-menu"
      className={cn(
        "fixed inset-0 z-[9999] transition-opacity duration-200 bp-lg:hidden",
        open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
      )}
      aria-hidden={!open}
    >
      {/* Solid scrim */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />

      {/* Slide-in Panel */}
      <nav
        aria-label="Mobile navigation"
        className={cn(
          "absolute inset-y-0 right-0 flex w-full max-w-[360px] flex-col border-l border-[var(--border)] bg-white",
          "transition-transform duration-[var(--dur-2)] ease-[var(--ease-out)]",
          open ? "translate-x-0" : "translate-x-full"
        )}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border)] px-5">
          <DropplyLogo size="sm" />
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="grid h-9 w-9 place-items-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-alt)] hover:text-[var(--ink)]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <p className="mb-2 text-12 font-semibold uppercase tracking-eyebrow text-[var(--ink-muted)]">
            Categories
          </p>
          <ul className="divide-y divide-[var(--border-soft)] border-y border-[var(--border-soft)]">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={onClose}
                  className="flex min-h-[52px] items-center justify-between text-17 font-semibold text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
                >
                  <span>{link.label}</span>
                  <ChevronRight size={16} className="text-[var(--ink-muted)]" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>

          <p className="mb-2 mt-6 text-12 font-semibold uppercase tracking-eyebrow text-[var(--ink-muted)]">
            More
          </p>
          <ul className="space-y-1">
            {[
              { label: "All Products", href: "/products" },
              { label: "Become a Buyer", href: "/become-buyer" },
              { label: "Become a Supplier", href: "/become-supplier" },
              { label: "About Dropply", href: "/about" },
              { label: "Contact Support", href: "/contact" },
            ].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onClose}
                  className="flex min-h-[44px] items-center text-14 text-[var(--ink-muted-80)] hover:text-[var(--accent)]"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="shrink-0 space-y-2.5 border-t border-[var(--border)] bg-[var(--surface-alt)] p-5">
          <Button
            type="button"
            variant="secondary"
            block
            icon={<ShoppingBag size={16} />}
            onClick={() => {
              onClose();
              onOpenCart();
            }}
          >
            Cart {cartCount > 0 ? `(${cartCount})` : ""}
          </Button>
          {userRole ? (
            <Button asChild variant="primary" block onClick={onClose}>
              <Link href={accountHref}>
                <User size={16} />
                {accountLabel}
              </Link>
            </Button>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <Button asChild variant="outline" size="sm" onClick={onClose}>
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild variant="primary" size="sm" onClick={onClose}>
                <Link href="/register/buyer">Register</Link>
              </Button>
            </div>
          )}
        </div>
      </nav>
    </div>
  );
}
