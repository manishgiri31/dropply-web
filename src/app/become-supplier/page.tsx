import Link from "next/link";
import { Factory, IndianRupee, Layers, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/technical";

export const metadata = {
  title: "Become a Dropshipping Supplier",
  description:
    "List your hardware, fastener, plywood, or sanitaryware factory SKUs on Dropply with zero inventory warehousing fees.",
};

export default function BecomeSupplierPage() {
  const highlights = [
    {
      icon: Factory,
      title: "Zero Central Warehousing",
      desc: "Keep stock in your own factory or Jagadhri/Delhi NCR godown. Register your Shiprocket pickup warehouse once.",
    },
    {
      icon: Layers,
      title: "Automatic Sub-Order Splitting",
      desc: "When a B2B buyer checks out across multiple brands, your confirmed carton sub-orders land directly in your Supplier Portal.",
    },
    {
      icon: IndianRupee,
      title: "Transparent Ledger & Payouts",
      desc: "Track earned supplier payable per delivered AWB with AES-256-GCM encrypted bank settlement details.",
    },
    {
      icon: ShieldCheck,
      title: "Protected Wholesale Slabs",
      desc: "Control box MOQ packs, carton weight, dimensions, and multi-tier volume discounts while Dropply handles GST & logistics.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="mx-auto w-full max-w-page flex-1 px-4 py-12 bp-md:px-6">
        <Eyebrow>Factory &amp; Brand Partner Program</Eyebrow>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-neutral-900">
          Sell Nationwide Through Dropply Dropshipping
        </h1>
        <p className="mt-3 max-w-2xl text-base text-neutral-600">
          Built for building material manufacturers and master importers across HSN 8302, 7318, 4412, 3922, and 8481. Dispatch cartons from your gate via Shiprocket while Dropply settles invoices directly.
        </p>

        <div className="mt-8 grid gap-5 bp-md:grid-cols-2">
          {highlights.map((h) => {
            const Icon = h.icon;
            return (
              <Card key={h.title} className="p-6">
                <Icon className="h-6 w-6 text-[#DC2626]" />
                <h2 className="mt-3 text-base font-bold text-neutral-900">{h.title}</h2>
                <p className="mt-2 text-sm text-neutral-600">{h.desc}</p>
              </Card>
            );
          })}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/register/supplier">
            <Button size="lg">Apply as Supplier</Button>
          </Link>
          <Link href="/supplier">
            <Button size="lg" variant="secondary">Existing Supplier Login</Button>
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
