import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Wrench, Bath, DoorOpen, Droplets, Hammer } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BreadcrumbJsonLd, ItemListJsonLd, WebPageJsonLd } from "@/components/seo/json-ld";

export const metadata: Metadata = {
  title: "Shop by Use | Dropply Enterprises",
  description:
    "Browse wholesale hardware, fasteners, plywood fittings, and sanitaryware organized by project application.",
};

const USE_CASES = [
  {
    title: "Modular Kitchen & Cabinetry",
    description: "Hydraulic soft-close hinges, telescopic drawer channels, cabinet handles, and chipboard screws.",
    href: "/products?category=architectural-furniture-hardware",
    icon: Wrench,
    tags: ["HSN 8302", "18% GST", "Soft-Close"],
  },
  {
    title: "Doors, Windows & Security",
    description: "Mortise locks, heavy-duty tower bolts, hydraulic door closers, and stainless steel butt hinges.",
    href: "/products?category=architectural-furniture-hardware",
    icon: DoorOpen,
    tags: ["SS 304", "Heavy Duty", "Commercial"],
  },
  {
    title: "Bathroom & Sanitary Installations",
    description: "Dual-flush PVC cisterns, heavy-duty seat covers, PTMT accessories, and anti-cockroach floor traps.",
    href: "/products?category=plastic-pvc-sanitaryware",
    icon: Bath,
    tags: ["HSN 3922", "PTMT", "Leak-Proof"],
  },
  {
    title: "Plumbing & Water Supply",
    description: "Forged brass bib cocks, CP angle valves, quarter-turn pillar taps, and CPVC ball valves.",
    href: "/products?category=taps-valves-plumbing-fittings",
    icon: Droplets,
    tags: ["HSN 8481", "Forged Brass", "Quarter-Turn"],
  },
  {
    title: "Interior Carpentry & Fastening",
    description: "IS:710 BWP marine plywood, blockboards, drywall gypsum screws, and wedge anchor fasteners.",
    href: "/products?category=screws-bolts-fasteners",
    icon: Hammer,
    tags: ["HSN 7318", "IS:710", "Bulk Cartons"],
  },
];

export default function ShopByUsePage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <Navbar />
      <WebPageJsonLd
        title="Shop by Use | Dropply Enterprises"
        description="Browse wholesale hardware and building materials by project application."
        path="/shop-by-use"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Shop by Use", path: "/shop-by-use" },
        ]}
      />
      <ItemListJsonLd
        name="Shop by Project Use"
        items={USE_CASES.map((u) => ({ name: u.title, url: u.href }))}
      />

      <main className="mx-auto w-full max-w-page flex-1 px-4 py-10 md:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-12 font-semibold uppercase tracking-wide text-[var(--accent)]">
            Application Directory
          </p>
          <h1 className="mt-2 text-title-sm font-semibold tracking-tight md:text-title">
            Shop by Use
          </h1>
          <p className="mt-3 text-body text-[var(--muted)]">
            Source factory-direct cartons matched to your site requirement—from modular kitchens to commercial plumbing.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {USE_CASES.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                href={item.href}
                className="group flex flex-col justify-between rounded-[18px] border border-[var(--border)] bg-white p-6 transition-colors hover:border-[var(--accent)]"
              >
                <div>
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Icon size={20} />
                  </div>
                  <h2 className="mt-4 text-lg font-semibold text-[var(--ink)] group-hover:text-[var(--accent)]">
                    {item.title}
                  </h2>
                  <p className="mt-2 text-14 leading-relaxed text-[var(--muted)]">
                    {item.description}
                  </p>
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-[var(--border)] pt-4">
                  <div className="flex flex-wrap gap-1.5">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-[var(--surface-alt)] px-2.5 py-0.5 text-11 font-medium text-[var(--muted)]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <ArrowRight size={16} className="text-[var(--accent)]" />
                </div>
              </Link>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
