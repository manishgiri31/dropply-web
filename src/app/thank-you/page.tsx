import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { CheckmarkDraw } from "@/components/motion/creative-effects";
import { BreadcrumbJsonLd, WebPageJsonLd } from "@/components/seo/json-ld";

export const metadata: Metadata = {
  title: "Thank You | Dropply Enterprises",
  description: "Your request has been received by the Dropply Enterprises trade desk.",
  robots: { index: false, follow: true },
};

export default function ThankYouPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface)] text-[var(--ink)]">
      <Navbar />
      <WebPageJsonLd
        title="Thank You | Dropply Enterprises"
        description="Confirmation page for Dropply Enterprises enquiries and orders."
        path="/thank-you"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Thank You", path: "/thank-you" },
        ]}
      />

      <main className="mx-auto flex w-full max-w-page flex-1 flex-col items-center justify-center px-4 py-20 text-center md:px-6">
        <CheckmarkDraw />
        <h1 className="mt-6 text-title-sm font-semibold tracking-tight text-[var(--ink)] md:text-title">
          Request Received
        </h1>
        <p className="mt-3 max-w-md text-body text-[var(--muted)]">
          Thank you for contacting Dropply Enterprises. Our Yamuna Nagar trade desk responds to enquiries within 1 business day (Mon–Sat, 9:30 AM – 7:00 PM IST).
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild variant="primary" size="lg">
            <Link href="/products">
              Continue Browsing <ArrowRight size={16} />
            </Link>
          </Button>
          <Button asChild variant="secondary" size="lg">
            <Link href="/buyer">Open Buyer Portal</Link>
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  );
}
