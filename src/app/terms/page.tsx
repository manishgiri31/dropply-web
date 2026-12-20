import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Eyebrow } from "@/components/ui/technical";
import { getCompanySellerInfo } from "@/lib/tax/seller-config";

export const metadata = {
  title: "Terms & Conditions",
};

export default function TermsPage() {
  const company = getCompanySellerInfo();
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 bp-md:px-6 space-y-6">
        <Eyebrow>Platform Trade Agreement</Eyebrow>
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900">Terms &amp; Conditions</h1>
        <p className="text-sm leading-relaxed text-neutral-600">
          These terms govern B2B procurement and dropshipping transactions executed on {company.website} operated by {company.legalName} (GSTIN: {company.gstin}).
        </p>
        <section className="space-y-2 text-sm text-neutral-600">
          <h2 className="text-base font-bold text-neutral-900">1. Wholesale MOQ &amp; Carton Slabs</h2>
          <p>
            Products are sold in factory-sealed box/carton packs meeting each SKU&apos;s stated MOQ. Volume slab discounts apply dynamically based on pack quantities ordered per variant.
          </p>
        </section>
        <section className="space-y-2 text-sm text-neutral-600">
          <h2 className="text-base font-bold text-neutral-900">2. GST Invoicing &amp; Jurisdiction</h2>
          <p>
            Buyer GSTIN is printed on tax invoices only after verification. Intra-state Haryana (06) shipments attract CGST + SGST; inter-state dispatches attract IGST. All disputes are subject to the exclusive jurisdiction of courts in Yamunanagar, Haryana.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
