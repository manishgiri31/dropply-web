import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/technical";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Cancellation & Refund Policy",
};

export default async function CancellationPolicyPage() {
  let pre = 2.0;
  let post = 20.0;
  try {
    const policy = await prisma.cancellationPolicy.findUnique({ where: { id: "singleton" } });
    if (policy) {
      pre = policy.preShipChargePercent;
      post = policy.postShipChargePercent;
    }
  } catch {
    // use defaults if DB offline
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 bp-md:px-6">
        <Eyebrow>B2B Trade Terms</Eyebrow>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-neutral-900">
          Cancellation, RTO &amp; Refund Policy
        </h1>
        <div className="mt-8 space-y-6">
          <Card className="p-6">
            <h2 className="text-base font-bold text-neutral-900">
              1. Pre-Dispatch Cancellation ({pre}% Gateway &amp; Handling Fee)
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">
              Buyers may self-cancel confirmed orders while all supplier sub-orders remain in <code>PENDING_PACKING</code> or <code>MANIFESTED</code> (prior to Shiprocket physical pickup scan). A {pre}% payment gateway/processing charge applies unless waived by Admin.
            </p>
          </Card>
          <Card className="p-6">
            <h2 className="text-base font-bold text-neutral-900">
              2. Post-Dispatch Cancellation ({post}% Freight &amp; Restocking Fee)
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">
              Once Shiprocket records physical pickup or a shipment transitions past manifest, heavy building material cartons incur bidirectional freight and supplier restocking charges ({post}%). Post-dispatch cancellations require Admin desk review.
            </p>
          </Card>
          <Card className="p-6">
            <h2 className="text-base font-bold text-neutral-900">
              3. Refund Settlement Timeline
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">
              Approved Razorpay refunds are initiated via API to the original payment method within 1-2 business days and reflect in 5-7 banking days. Manual UPI/RTGS refunds are settled to your verified firm bank account.
            </p>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
