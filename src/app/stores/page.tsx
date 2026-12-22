import type { Metadata } from "next";
import { MapPin, Clock, Phone, Mail } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import {
  BreadcrumbJsonLd,
  LocalBusinessJsonLd,
  WebPageJsonLd,
} from "@/components/seo/json-ld";
import { getCompanySellerInfo } from "@/lib/tax/seller-config";

export const metadata: Metadata = {
  title: "Store & Hub Locator | Dropply Enterprises",
  description:
    "Visit Dropply Enterprises Yamuna Nagar dispatch hub, trade counter, and regional pickup points.",
};

const HUBS = [
  {
    name: "Yamuna Nagar HQ & Dispatch Hub",
    badge: "Primary Hub",
    address: "Khadda Colony, Garhi Road, Old Hamida, Yamuna Nagar, Haryana 135001",
    hours: "Mon – Sat: 9:30 AM – 7:00 PM IST",
    phone: "+91 72067 94749",
    services: "Wholesale Counter Pickup, Bulk Carton Dispatch, GST Billing Desk",
  },
  {
    name: "Jagadhri Brass & Hardware Trade Desk",
    badge: "Regional Partner",
    address: "Industrial Area, Jagadhri Road, Yamuna Nagar, Haryana 135003",
    hours: "Mon – Sat: 10:00 AM – 6:30 PM IST",
    phone: "+91 72067 94749",
    services: "Sample Inspection, OEM Packaging & QC Drop-Off",
  },
];

export default function StoresPage() {
  const company = getCompanySellerInfo();

  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />
      <WebPageJsonLd
        title="Store & Hub Locator | Dropply Enterprises"
        description="Dropply Enterprises dispatch hubs, addresses, and opening hours."
        path="/stores"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Store Locator", path: "/stores" },
        ]}
      />
      <LocalBusinessJsonLd />

      <main className="mx-auto w-full max-w-page flex-1 px-4 py-10 md:px-6 lg:px-8">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-12 font-semibold uppercase tracking-wide text-[var(--accent)]">
            <MapPin size={14} /> Hubs &amp; Trade Counters
          </div>
          <h1 className="mt-2 text-title-sm font-semibold tracking-tight md:text-title">
            Store &amp; Hub Locator
          </h1>
          <p className="mt-2 text-body text-[var(--muted)]">
            Inspect samples, coordinate bulk carton pickups, or connect with our Haryana dispatch desk.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {HUBS.map((hub) => (
            <div
              key={hub.name}
              className="rounded-[18px] border border-[var(--border)] bg-white p-6"
            >
              <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-12 font-semibold text-[var(--accent)]">
                {hub.badge}
              </span>
              <h2 className="mt-4 text-lg font-semibold text-[var(--ink)]">{hub.name}</h2>
              <div className="mt-4 space-y-2.5 text-14 text-[var(--muted)]">
                <p className="flex items-start gap-2.5">
                  <MapPin size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                  <span>{hub.address}</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Clock size={16} className="shrink-0 text-[var(--accent)]" />
                  <span>{hub.hours}</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Phone size={16} className="shrink-0 text-[var(--accent)]" />
                  <span>{hub.phone}</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Mail size={16} className="shrink-0 text-[var(--accent)]" />
                  <span>{company.email}</span>
                </p>
              </div>
              <div className="mt-4 border-t border-[var(--border)] pt-3 text-12 text-[var(--muted)]">
                {hub.services}
              </div>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
