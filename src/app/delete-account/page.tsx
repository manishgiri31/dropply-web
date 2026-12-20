import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/technical";
import { getCompanySellerInfo } from "@/lib/tax/seller-config";

export const metadata = {
  title: "Account Deletion Request",
};

export default function DeleteAccountPage() {
  const company = getCompanySellerInfo();
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 bp-md:px-6">
        <Eyebrow>Account &amp; Privacy Control</Eyebrow>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-neutral-900">
          Request Account Deactivation &amp; Deletion
        </h1>
        <Card className="mt-6 p-6 space-y-4">
          <p className="text-sm text-neutral-600">
            Active buyers and suppliers may request closure of their Dropply login credentials after settling any open orders, unpaid 20% advance balances, or pending supplier ledger payouts.
          </p>
          <p className="text-sm text-neutral-600">
            Send your registered email and firm GSTIN/PAN via our Contact Desk or email{" "}
            <a href={`mailto:${company.email}`} className="font-semibold underline text-neutral-900">
              {company.email}
            </a>{" "}
            with subject <strong>Account Deletion Request</strong>.
          </p>
          <Link href="/contact">
            <Button>Open Support Request</Button>
          </Link>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
