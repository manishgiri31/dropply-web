import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Eyebrow } from "@/components/ui/technical";
import { getCompanySellerInfo } from "@/lib/tax/seller-config";

export const metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPage() {
  const company = getCompanySellerInfo();
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 bp-md:px-6 space-y-6">
        <Eyebrow>Data Protection &amp; DPDP Compliance</Eyebrow>
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900">Privacy Policy</h1>
        <p className="text-sm leading-relaxed text-neutral-600">
          {company.legalName} (&quot;Dropply&quot;, located at {company.address}) processes business registration, GSTIN, PAN, bank payout, and delivery information solely to facilitate B2B wholesale transactions, GST invoicing, and Shiprocket freight fulfillment.
        </p>
        <section className="space-y-2 text-sm text-neutral-600">
          <h2 className="text-base font-bold text-neutral-900">Security Controls</h2>
          <p>
            Sensitive supplier bank account numbers are encrypted at rest with AES-256-GCM before storage. KYC documents uploaded by buyers and suppliers are stored in private object storage buckets and accessed exclusively via short-lived pre-signed URLs.
          </p>
        </section>
        <section className="space-y-2 text-sm text-neutral-600">
          <h2 className="text-base font-bold text-neutral-900">Data Retention &amp; Deletion</h2>
          <p>
            Tax invoices and statutory ledger records are retained for 8 years per Indian GST Act requirements. Account closure or non-statutory profile deletion requests can be submitted via our Account Deletion page or by emailing {company.email}.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
