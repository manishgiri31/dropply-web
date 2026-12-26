import Link from "next/link";
import { getCompanySellerInfo } from "@/lib/tax/seller-config";
import { DropplyLogo } from "@/components/brand/dropply-logo";

const footerColumns = [
  {
    title: "Shop & Discover",
    links: [
      { label: "All Products", href: "/products" },
      { label: "Product Categories", href: "/categories" },
      { label: "Shop by Use", href: "/shop-by-use" },
      { label: "Shop by Brand", href: "/brands" },
      { label: "Compare Products", href: "/compare" },
      { label: "Trade Bundles", href: "/bundles" },
      { label: "Subscriptions", href: "/subscriptions" },
      { label: "Replacement Parts", href: "/replacement-parts" },
      { label: "Gift & Kit Finder", href: "/gift-finder" },
    ],
  },
  {
    title: "Guides & Tools",
    links: [
      { label: "Buying Guides", href: "/guides/buying" },
      { label: "Size & Fit Guides", href: "/guides/size-and-fit" },
      { label: "Compatibility Guides", href: "/guides/compatibility" },
      { label: "Product Setup Guides", href: "/guides/setup" },
      { label: "Track Order", href: "/track-order" },
      { label: "Store & Hub Locator", href: "/stores" },
    ],
  },
  {
    title: "Partners & Support",
    links: [
      { label: "Become a Buyer", href: "/become-buyer" },
      { label: "Become a Supplier", href: "/become-supplier" },
      { label: "Buyer Portal", href: "/buyer" },
      { label: "Supplier Portal", href: "/supplier" },
      { label: "FAQs", href: "/faq" },
      { label: "About Dropply", href: "/about" },
      { label: "Contact Us", href: "/contact" },
    ],
  },
  {
    title: "Policies",
    links: [
      { label: "Shipping & Delivery", href: "/shipping-and-delivery" },
      { label: "Returns & Exchanges", href: "/returns-and-exchanges" },
      { label: "Warranty Coverage", href: "/warranty" },
      { label: "Cancellation Policy", href: "/cancellation-policy" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Cookie Policy", href: "/cookies" },
      { label: "Terms of Service", href: "/terms" },
    ],
  },
];

/**
 * Minimalist Parchment Footer per DESIGN.md:
 * - #f5f5f7 canvas, crisp 1px top divider, dense scannable links.
 * - Strictly Dropply Enterprises details; no legacy branding or app store links.
 */
export function Footer() {
  const company = getCompanySellerInfo();
  const phoneHref = `tel:${company.phone.replace(/\s+/g, "")}`;
  const whatsappDigits = company.whatsapp.replace(/\D/g, "");

  return (
    <footer className="site-footer border-t border-[var(--border)] bg-[var(--surface-alt)] py-16 font-store text-12 text-[var(--muted)] print:hidden">
      <div className="mx-auto max-w-page px-4 md:px-6 lg:px-8">
        <div className="flex flex-col gap-3 border-b border-[var(--border)] pb-6 md:flex-row md:items-center md:justify-between">
          <DropplyLogo size="sm" />
          <p className="text-14 text-[var(--ink-muted-80)]">
            Manufacturer &amp; direct seller of hardware, plywood fittings &amp; sanitaryware from Yamuna Nagar, Haryana.{" "}
            <Link href="/products" className="text-[var(--accent)] hover:underline">
              Browse catalog &rsaquo;
            </Link>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-x-8 gap-y-10 py-10 md:grid-cols-5">
          {footerColumns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="mb-3 text-14 font-semibold tracking-caption-tight text-[var(--ink)]">
                {col.title}
              </h2>
              <ul className="space-y-2.5">
                {col.links.map((item) => (
                  <li key={item.href + item.label}>
                    <Link
                      href={item.href}
                      className="text-12 text-[var(--ink-muted-80)] transition-colors hover:text-[var(--accent)] hover:underline"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="col-span-2 md:col-span-1">
            <h2 className="mb-3 text-14 font-semibold tracking-caption-tight text-[var(--ink)]">
              {company.displayName}
            </h2>
            <address className="space-y-2 not-italic leading-relaxed text-[var(--ink-muted-80)]">
              <p>{company.address}</p>
              <p>
                <a href={phoneHref} className="hover:text-[var(--accent)] hover:underline">
                  {company.phone}
                </a>
                {whatsappDigits && (
                  <>
                    <span aria-hidden="true" className="mx-1.5 text-[var(--ink-muted)]">·</span>
                    <a
                      href={`https://wa.me/${whatsappDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[var(--accent)] hover:underline"
                    >
                      WhatsApp
                    </a>
                  </>
                )}
              </p>
              <p>
                <a
                  href={`mailto:${company.email}`}
                  className="hover:text-[var(--accent)] hover:underline"
                >
                  {company.email}
                </a>
              </p>
              <p>
                Accounts:{" "}
                <a
                  href={`mailto:${company.accountsEmail}`}
                  className="hover:text-[var(--accent)] hover:underline"
                >
                  {company.accountsEmail}
                </a>
              </p>
              <p className="font-mono text-10 text-[var(--ink)]">
                GSTIN: {company.gstin}
              </p>
            </address>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-[var(--border)] pt-6 text-12 text-[var(--ink-muted)] md:flex-row md:items-center md:justify-between">
          <p>
            &copy; {new Date().getFullYear()} {company.displayName}. All rights reserved.
          </p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <a href={company.website} className="hover:text-[var(--accent)] hover:underline">
              dropply.in
            </a>
            <span aria-hidden="true">|</span>
            <Link href="/sitemap.xml" className="hover:text-[var(--accent)] hover:underline">
              Sitemap
            </Link>
            <span aria-hidden="true">|</span>
            <span>{company.stateName} (Code {company.stateCode})</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
