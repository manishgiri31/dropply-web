import Link from "next/link";
import { Clock, ShieldAlert } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Account Pending Approval",
};

export default function PendingApprovalPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="mx-auto flex w-full max-w-xl flex-1 items-center px-4 py-16">
        <Card className="w-full p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <Clock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-neutral-900">
            KYC Verification Under Review
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Thank you for registering with Dropply Enterprises. Our Yamunanagar trade compliance desk reviews GSTIN, PAN, and Shiprocket warehouse credentials within 4 business hours.
          </p>
          <div className="mt-5 flex items-center justify-center gap-2 rounded bg-neutral-50 px-3 py-2 text-xs text-neutral-600">
            <ShieldAlert className="h-4 w-4 text-neutral-500" />
            <span>You will receive a WhatsApp &amp; Email confirmation on activation.</span>
          </div>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/products">
              <Button variant="secondary">Browse Catalog</Button>
            </Link>
            <Link href="/contact">
              <Button>Contact Compliance Desk</Button>
            </Link>
          </div>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
