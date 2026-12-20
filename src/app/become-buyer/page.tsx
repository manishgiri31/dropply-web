import Link from "next/link";
import { CheckCircle2, FileText, PackageCheck, Truck } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/technical";

export const metadata = {
  title: "Become a B2B Buyer",
  description:
    "Register your hardware, plywood, or sanitaryware dealership on Dropply for carton slab pricing and pan-India Shiprocket dispatch.",
};

export default function BecomeBuyerPage() {
  const perks = [
    {
      icon: PackageCheck,
      title: "Carton Volume Slab Pricing",
      desc: "Unlock tiered rates across 1-4 cartons, 5-19 cartons, and 20+ bulk pallet lots directly from factory pricing slabs.",
    },
    {
      icon: FileText,
      title: "Verified GST Tax Invoices",
      desc: "Claim full input tax credit with auto-split Haryana 06 CGST/SGST or IGST tax invoices generated on confirmation.",
    },
    {
      icon: Truck,
      title: "Direct Factory Dispatch",
      desc: "Every sub-order is packed at origin factory hubs and tracked end-to-end via Shiprocket B2C & LTL freight.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="mx-auto w-full max-w-page flex-1 px-4 py-12 bp-md:px-6">
        <Eyebrow>B2B Trade Account Onboarding</Eyebrow>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-neutral-900">
          Source Building Materials Direct at Factory Carton Slabs
        </h1>
        <p className="mt-3 max-w-2xl text-base text-neutral-600">
          Hardware counters, plywood showrooms, MEP contractors, and sanitaryware distributors get instant access to verified multi-supplier stock with flexible payment modes (100% Prepaid, 20% Advance, or UPI UTR verification).
        </p>

        <div className="mt-8 grid gap-5 bp-md:grid-cols-3">
          {perks.map((p) => {
            const Icon = p.icon;
            return (
              <Card key={p.title} className="p-6">
                <Icon className="h-6 w-6 text-[#DC2626]" />
                <h2 className="mt-4 text-base font-bold text-neutral-900">{p.title}</h2>
                <p className="mt-2 text-sm text-neutral-600">{p.desc}</p>
              </Card>
            );
          })}
        </div>

        <Card className="mt-10 p-6 bp-md:p-8">
          <h2 className="text-lg font-bold text-neutral-900">KYC Documents Recommended</h2>
          <ul className="mt-4 grid gap-2 text-sm text-neutral-700 bp-md:grid-cols-2">
            {[
              "Firm Name & Active GSTIN (optional for unregistered counters, required for ITC)",
              "PAN Card & Authorized Signatory Mobile Number (OTP verified)",
              "Delivery Counter / Godown Address with serviceable PIN code",
              "Shop Board Photo & Business Registration (optional fast-track KYC)",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6">
            <Link href="/register/buyer">
              <Button size="lg">Register as B2B Buyer</Button>
            </Link>
          </div>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
