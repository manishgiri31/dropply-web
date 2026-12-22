"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Menu, X, ArrowLeft, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Spinner } from "@/components/ui/spinner";
import { DropplyLogo } from "@/components/brand/dropply-logo";

export interface PortalNavItem {
  key: string;
  label: string;
  icon: LucideIcon;
  href?: string;
  badge?: string | number;
}

interface PortalSidebarProps {
  portalTitle: string;
  roleLabel: string;
  userName: string;
  userSub?: string;
  items: PortalNavItem[];
  activeKey: string;
  onSelect?: (key: string) => void;
  sellerTheme?: boolean;
}

export function PortalSidebar({
  portalTitle,
  roleLabel,
  userName,
  userSub,
  items,
  activeKey,
  onSelect,
  sellerTheme = true,
}: PortalSidebarProps) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const SidebarContent = () => (
    <div className={cn("flex h-full flex-col", sellerTheme && "mx-seller")}>
      {/* Brand Masthead */}
      <div className="border-b border-[var(--border-color)] p-5">
        <Link href="/" className="flex items-center gap-3">
          <DropplyLogo size="lg" showWordmark={false} />
          <div>
            <div className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              DROPPLY<span className="text-[var(--accent)]">.</span>
            </div>
            <div className="text-12 text-[var(--text-muted)]">
              Dropply Enterprises
            </div>
            <div className="mt-0.5 text-12 font-semibold text-[var(--accent-text)]">
              {portalTitle}
            </div>
          </div>
        </Link>
      </div>

      {/* Identity Card */}
      <div className="px-4 pb-2 pt-4">
        <div className="rounded-[12px] border border-[var(--border-color)] bg-[var(--surface-0)] p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-sm bg-[var(--accent-soft)]">
              <span className="text-xs font-semibold text-[var(--accent-text)]">
                {(userName || "D").charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                {userName}
              </div>
              {userSub && (
                <div className="truncate font-mono text-12 text-[var(--text-muted)]">
                  {userSub}
                </div>
              )}
            </div>
          </div>
          <div className="mt-2">
            <span className="inline-block rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-12 font-semibold uppercase text-[var(--accent-text)]">
              {roleLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Nav Items */}
      <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
        {items.map((item) => {
          const isActive = activeKey === item.key;
          const Icon = item.icon;
          const cls = cn(
            "flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2.5 text-left text-14 font-medium transition-colors duration-[var(--dur-2)]",
            isActive
              ? "bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold"
              : "text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
          );

          const inner = (
            <>
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  size={17}
                  className={cn(
                    "flex-shrink-0",
                    isActive ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span className="tnum rounded-full bg-mx-black px-2 py-0.5 text-[11px] font-semibold text-white">
                  {item.badge}
                </span>
              )}
            </>
          );

          if (item.href) {
            return (
              <Link
                key={item.key}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cls}
              >
                {inner}
              </Link>
            );
          }

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                onSelect?.(item.key);
                setMobileOpen(false);
              }}
              className={cls}
            >
              {inner}
            </button>
          );
        })}

        <div className="pt-3">
          <Link
            href="/products"
            className="flex items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft size={14} />
            Wholesale Storefront
          </Link>
        </div>
      </nav>

      {/* Sign Out */}
      <div className="border-t border-[var(--border-color)] p-3">
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--text-muted)] transition-colors hover:bg-red-50 hover:text-[var(--sig-danger-fg)] disabled:opacity-60"
        >
          {signingOut ? (
            <Spinner size={17} className="text-[var(--sig-danger-fg)]" />
          ) : (
            <LogOut size={17} />
          )}
          {signingOut ? "Signing out..." : "Sign Out"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="portal-sidebar md:flex-shrink-0 print:hidden">
      <aside className="hidden w-64 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)] md:sticky md:top-0 md:flex md:h-screen">
        <SidebarContent />
      </aside>

      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation"
        className="fixed left-4 top-3 z-50 rounded-lg border border-[var(--border-color)] bg-white p-2 shadow-s1 md:hidden"
      >
        <Menu size={20} className="text-[var(--text-primary)]" />
      </button>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)] animate-slide-in-left">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-4 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X size={20} />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}
    </div>
  );
}
