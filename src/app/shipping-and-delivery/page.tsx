import Link from "next/link";
import type { Metadata } from "next";
import { Truck, Clock, MapPin } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import {
  BreadcrumbJsonLd,
  JsonLd,
  WebPageJsonLd,
  buildShippingDetailsSchema,
} from "@/components/seo/json-ld";

export const metadata: Metadata = {
  title: "Shipping & Delivery | Dropply Enterprises",
  description:
    "Pan-India B2B carton shipping rates, Yamunanagar dispatch SLAs, and courier tracking via Delhivery & Shiprocket.",
};

export default function ShippingAndDeliveryPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />
      <WebPageJsonLd
        title="Shipping & Delivery | Dropply Enterprises"
        description="B2B freight rates, dispatch SLAs, and delivery timelines across India."
        path="/shipping-and-delivery"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Shipping & Delivery", path: "/shipping-and-delivery" },
        ]}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          ...buildShippingDetailsSchema(110),
        }}
      />

      <main className="mx-auto w-full max-w-page flex-1 px-4 py-10 md:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-12 font-semibold uppercase tracking-wide text-[var(--accent)]">
            <Truck size={14} /> Logistics &amp; Freight
          </div>
          <h1 className="mt-2 text-title-sm font-semibold tracking-tight md:text-title">
            Shipping &amp; Delivery
          </h1>
          <p className="mt-2 text-body text-[var(--muted)]">
            Dispatched directly from our Yamuna Nagar, Haryana hub and verified factory warehouses across India.
          </p>

          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)] p-5">
              <Clock size={18} className="text-[var(--accent)]" />
              <h2 className="mt-3 text-base font-semibold text-[var(--ink)]">Dispatch SLA</h2>
              <p className="mt-1 text-14 text-[var(--muted)]">
                1–2 business days handling time after payment/UPI verification.
              </p>
            </div>
            <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)] p-5">
              <MapPin size={18} className="text-[var(--accent)]" />
              <h2 className="mt-3 text-base font-semibold text-[var(--ink)]">Transit Windows</h2>
              <p className="mt-1 text-14 text-[var(--muted)]">
                North India: 2–3 days · Metro &amp; West/South India: 4–6 business days.
              </p>
            </div>
          </div>

          <div className="mt-8 rounded-[18px] border border-[var(--border)] bg-white p-6 text-14 leading-relaxed text-[var(--muted)]">
            <h2 className="text-base font-semibold text-[var(--ink)]">Zone Shipping Rates</h2>
            <p className="mt-2">
              Freight is calculated dynamically by carton volumetric weight and destination pincode at checkout (starting from ₹110 for 2 kg base parcels in North India).
            </p>
            <div className="mt-4">
              <Link href="/track-order" className="font-semibold text-[var(--accent)] hover:underline">
                Track an Existing Shipment &rarr;
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
