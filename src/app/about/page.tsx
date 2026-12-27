import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/technical";
import { getCompanySellerInfo } from "@/lib/tax/seller-config";

export const metadata = {
  title: "About Dropply Enterprises",
  description:
    "Manufacturer and direct seller of architectural hardware, plywood fittings, fasteners, and sanitaryware in Yamunanagar, Haryana (State Code 06).",
};

export default function AboutPage() {
  const company = getCompanySellerInfo();
  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface)] text-[var(--ink)]">
      <Navbar />
      <main className="mx-auto w-full max-w-page flex-1 px-4 py-12 bp-md:px-6">
        <div className="max-w-3xl">
          <Eyebrow>Manufacturer &amp; Direct Seller · Yamunanagar, Haryana</Eyebrow>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--ink)]">
            About {company.legalName}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[var(--muted)]">
            Headquartered in the Yamunanagar-Jagadhri plywood, metalware, and sanitaryware belt of Haryana (State Code {company.stateCode}), {company.legalName} manufactures and directly supplies architectural hardware, fasteners, plywood &amp; furniture fittings, and sanitaryware to hardware counters, builders, interior contractors, and retailers across India — with zero middlemen.
          </p>
        </div>

        <div className="mt-10 grid gap-6 bp-md:grid-cols-3">
          <Card className="p-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--ink)]">
              5 Core HSN Verticals
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Architectural Hardware (8302), Fasteners (7318), Plywood &amp; Laminates (4412), Plastic Sanitaryware (3922), and Brass Taps &amp; Valves (8481).
            </p>
          </Card>
          <Card className="p-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--ink)]">
              Direct Factory Supply
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Every order ships directly from our manufacturing and supply facility via Shiprocket Air/Surface with live AWB tracking and zero middlemen markups.
            </p>
          </Card>
          <Card className="p-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--ink)]">
              100% GST Compliance
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Automated intra-state Haryana 06 CGST/SGST and inter-state IGST calculation, A4 GST tax invoices under GSTIN {company.gstin}, and verified ITC billing.
            </p>
          </Card>
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/become-buyer">
            <Button>Become a B2B Buyer</Button>
          </Link>
          <Link href="/become-supplier">
            <Button variant="secondary">Partner as Supplier</Button>
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
