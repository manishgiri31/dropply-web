"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { DropplyLogo } from "@/components/brand/dropply-logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/input";
import { useCartDrawer } from "@/components/cart/cart-context";
import { SPRING_SNAPPY } from "@/lib/motion";
import { MobileNav, type NavCategoryLink } from "./mobile-nav";

const CATEGORY_LINKS: NavCategoryLink[] = [
  {
    label: "Categories",
    href: "/categories",
  },
  {
    label: "Shop by Use",
    href: "/shop-by-use",
  },
  {
    label: "Brands",
    href: "/brands",
  },
  {
    label: "Bundles",
    href: "/bundles",
  },
  {
    label: "Guides",
    href: "/guides/buying",
  },
];

/**
 * Sticky minimal Header / Navbar per DESIGN.md:
 * - Strictly flat solid white surface, 1px hairline border (ZERO glassmorphism / blur / shadow).
 * - Clean category nav: Hardware, Plywood & Furniture Fittings, Sanitaryware.
 * - Search bar trigger, account icon, cart icon with live badge.
 */
export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchVal, setSearchVal] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { user, itemCount, openCart } = useCartDrawer();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1068px)");
    const onChange = () => mq.matches && setMobileOpen(false);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const role = user?.role ?? "";
  const accountHref =
    role === "BUYER"
      ? "/buyer"
      : role === "SUPPLIER"
        ? "/supplier"
        : role === "ADMIN" || role === "SUPER_ADMIN" || role === "STAFF"
          ? "/admin"
          : "/login";
  const accountLabel =
    role === "BUYER"
      ? "Buyer Portal"
      : role === "SUPPLIER"
        ? "Supplier Portal"
        : role
          ? "Admin Console"
          : "Sign in";

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchVal.trim();
    setSearchOpen(false);
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
  }

  return (
    <>
      <header
        className={`site-header sticky top-0 z-[9990] border-b font-store transition-colors duration-200 print:hidden ${
          scrolled
            ? "border-[var(--border)] bg-[var(--surface)]/95 shadow-sm backdrop-blur-md"
            : "border-[var(--border-soft)] bg-[var(--surface)]"
        }`}
      >
        <nav
          aria-label="Main navigation"
          className="mx-auto flex h-14 max-w-page items-center justify-between gap-4 px-4 md:px-6 lg:px-8"
        >
          {/* Logo */}
          <Link
            href="/"
            className="shrink-0 rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
          >
            <DropplyLogo size="sm" />
          </Link>

          {/* Desktop Category Navigation */}
          <ul className="hidden items-center gap-7 bp-lg:flex">
            {CATEGORY_LINKS.map((link) => {
              const active = pathname === link.href || pathname.startsWith(link.href + "/");
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={`relative whitespace-nowrap py-1.5 text-14 font-normal transition-colors hover:text-[var(--accent)] ${
                      active ? "font-semibold text-[var(--accent)]" : "text-[var(--ink-muted-80)]"
                    }`}
                  >
                    {link.label}
                    {active && (
                      <motion.span
                        layoutId="nav-active-underline"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[var(--accent)]"
                      />
                    )}
                  </Link>
                </li>
              );
            })}
            <li>
              <Link
                href="/products"
                className={`relative whitespace-nowrap py-1.5 text-14 font-normal transition-colors hover:text-[var(--accent)] ${
                  pathname.startsWith("/products") ? "font-semibold text-[var(--accent)]" : "text-[var(--ink-muted-80)]"
                }`}
              >
                All Products
                {pathname.startsWith("/products") && (
                  <motion.span
                    layoutId="nav-active-underline"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[var(--accent)]"
                  />
                )}
              </Link>
            </li>
          </ul>

          {/* Right Utility Actions */}
          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label={searchOpen ? "Close search" : "Open search"}
              aria-expanded={searchOpen}
              className="grid h-10 w-10 place-items-center rounded-full text-[var(--ink)] transition-colors hover:bg-[var(--surface-alt)]"
            >
              {searchOpen ? <X size={18} strokeWidth={1.75} /> : <Search size={18} strokeWidth={1.75} />}
            </button>

            <Link
              href={accountHref}
              aria-label={accountLabel}
              title={accountLabel}
              className="grid h-10 w-10 place-items-center rounded-full text-[var(--ink)] transition-colors hover:bg-[var(--surface-alt)]"
            >
              <User size={18} strokeWidth={1.75} />
            </Link>

            <button
              type="button"
              onClick={openCart}
              aria-label={`Open cart${itemCount > 0 ? ` (${itemCount} boxes)` : ""}`}
              className="relative grid h-10 w-10 place-items-center rounded-full text-[var(--ink)] transition-colors hover:bg-[var(--surface-alt)]"
            >
              <ShoppingBag size={18} strokeWidth={1.75} />
              {itemCount > 0 && (
                <motion.span
                  key={itemCount}
                  initial={{ scale: 0.7 }}
                  animate={{ scale: 1 }}
                  transition={SPRING_SNAPPY}
                  className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-semibold leading-none text-white tnum"
                >
                  {itemCount > 99 ? "99+" : itemCount}
                </motion.span>
              )}
            </button>

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
              className="grid h-10 w-10 place-items-center rounded-full text-[var(--ink)] transition-colors hover:bg-[var(--surface-alt)] bp-lg:hidden"
            >
              <Menu size={20} strokeWidth={1.75} />
            </button>
          </div>
        </nav>

        {/* Expandable Search Bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={SPRING_SNAPPY}
              className="border-t border-[var(--border-soft)] bg-[var(--surface-alt)] px-4 py-3 md:px-6"
            >
              <form
                onSubmit={handleSearchSubmit}
                className="mx-auto flex max-w-narrow items-center gap-2.5"
                role="search"
                aria-label="Search wholesale catalog"
              >
                <SearchInput
                  autoFocus
                  value={searchVal}
                  onChange={(e) => setSearchVal(e.target.value)}
                  placeholder="Search hardware, plywood fittings, sanitaryware, SKU or HSN..."
                />
                <Button type="submit" variant="primary" size="md">
                  Search
                </Button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <MobileNav
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        returnFocusRef={menuButtonRef}
        links={CATEGORY_LINKS}
        userRole={user?.role}
        accountHref={accountHref}
        accountLabel={accountLabel}
        cartCount={itemCount}
        onOpenCart={openCart}
      />
    </>
  );
}
