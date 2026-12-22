import Link from "next/link";
import { ArrowLeft, Search, Package } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { TextDecode } from "@/components/motion/creative-effects";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface)] text-[var(--ink)]">
      <Navbar />
      <main className="mx-auto flex w-full max-w-page flex-1 flex-col items-center justify-center px-4 py-20 text-center md:px-6">
        <span className="rounded-full border border-[var(--border)] bg-[var(--surface-alt)] px-3.5 py-1 font-mono text-12 font-semibold text-[var(--accent)]">
          HTTP 404 · PAGE NOT FOUND
        </span>
        <h1 className="mt-5 text-[clamp(32px,5vw,52px)] font-semibold tracking-tight text-[var(--ink)]">
          <TextDecode text="This SKU or page has moved." />
        </h1>
        <p className="mt-3 max-w-md text-body text-[var(--muted)]">
          The page you requested could not be found. Browse our wholesale catalog or search by SKU, HSN code, or category.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild variant="primary" size="lg">
            <Link href="/products">
              <Package size={16} /> Browse Catalog
            </Link>
          </Button>
          <Button asChild variant="secondary" size="lg">
            <Link href="/search">
              <Search size={16} /> Search SKUs
            </Link>
          </Button>
          <Button asChild variant="ghost" size="lg">
            <Link href="/">
              <ArrowLeft size={16} /> Back Home
            </Link>
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  );
}
