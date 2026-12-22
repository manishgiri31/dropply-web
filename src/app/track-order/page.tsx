"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Truck, Search } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BreadcrumbJsonLd, WebPageJsonLd } from "@/components/seo/json-ld";

export default function TrackOrderPage() {
  const router = useRouter();
  const [orderId, setOrderId] = useState("");

  function handleTrack(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = orderId.trim();
    if (!cleaned) return;
    router.push(`/buyer/orders/${encodeURIComponent(cleaned)}/tracking`);
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />
      <WebPageJsonLd
        title="Order Tracking | Dropply Enterprises"
        description="Track live Shiprocket and Delhivery carton shipments for your Dropply wholesale orders."
        path="/track-order"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Track Order", path: "/track-order" },
        ]}
      />

      <main className="mx-auto w-full max-w-page flex-1 px-4 py-12 md:px-6 lg:px-8">
        <div className="mx-auto max-w-xl rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)] p-8">
          <div className="flex items-center gap-2 text-12 font-semibold uppercase tracking-wide text-[var(--accent)]">
            <Truck size={14} /> Live Shipment Status
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-[var(--ink)]">
            Track Your Wholesale Order
          </h1>
          <p className="mt-2 text-14 text-[var(--muted)]">
            Enter your Dropply Order ID to view live courier milestones, AWB number, and delivery ETA.
          </p>

          <form onSubmit={handleTrack} className="mt-6 flex gap-2">
            <Input
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="Enter Order ID (e.g. clx...)"
            />
            <Button type="submit">
              <Search size={15} /> Track
            </Button>
          </form>

          <div className="mt-6 border-t border-[var(--border)] pt-4 text-13 text-[var(--muted)]">
            Signed-in buyers can also view all active dispatches in{" "}
            <Link href="/buyer/orders" className="font-semibold text-[var(--accent)] hover:underline">
              Buyer Portal &rarr; Orders &amp; Tracking
            </Link>
            .
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
