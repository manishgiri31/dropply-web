import Link from "next/link";
import { ArrowRight, Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import type { StorefrontProductCardData } from "@/components/store/product-card";

export function FeaturedProductStack({
  products,
}: {
  products: StorefrontProductCardData[];
}) {
  if (products.length === 0) {
    return (
      <div className="rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)] p-6">
        <div className="text-12 font-semibold uppercase tracking-wide text-[var(--accent)]">
          Direct Product Catalog
        </div>
        <div className="mt-4 flex flex-col gap-3">
          {[
            { title: "Architectural Hardware", sub: "SS304 hinges, channels, handles", href: "/categories/architectural-furniture-hardware" },
            { title: "Plywood & Furniture Fittings", sub: "BWP marine ply, blockboards, laminates", href: "/categories/plywood-laminate-boards" },
            { title: "Sanitaryware & Plumbing", sub: "PVC cisterns, brass valves, bib cocks", href: "/categories/plastic-pvc-sanitaryware" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-center justify-between rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--accent)]"
            >
              <div>
                <div className="text-15 font-semibold text-[var(--ink)] group-hover:text-[var(--accent)]">
                  {item.title}
                </div>
                <div className="mt-0.5 text-13 text-[var(--muted)]">{item.sub}</div>
              </div>
              <ArrowRight size={16} className="text-[var(--muted)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--accent)]" />
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)] p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-11 font-semibold uppercase tracking-wide text-[var(--accent)]">
          Featured Products
        </span>
        <Link
          href="/products"
          className="text-12 font-semibold text-[var(--accent)] hover:underline"
        >
          All products &rsaquo;
        </Link>
      </div>

      <div className="mt-3.5 flex flex-col gap-2.5">
        {products.slice(0, 3).map((product) => {
          const firstVariant = product.variants[0];
          const lowestSlab =
            firstVariant?.pricingSlabs?.[firstVariant.pricingSlabs.length - 1]
              ?.buyerUnitPrice ??
            firstVariant?.baseBuyerPrice ??
            0;
          const hasSlab = firstVariant && lowestSlab < firstVariant.baseBuyerPrice;

          return (
            <Link
              key={product.id}
              href={`/products/${product.slug}`}
              className="group flex items-center gap-3.5 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-3 transition-all hover:border-[var(--accent)]"
            >
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[10px] bg-[var(--surface-alt)] p-2">
                {product.images?.[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={product.images[0]}
                    alt={product.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-105"
                  />
                ) : (
                  <Package size={22} className="text-[var(--ink-muted)]" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-10 text-[var(--muted)]">
                    {product.sku}
                  </span>
                  {firstVariant && (
                    <Badge variant="accent" shape="pill" className="px-2 py-0 text-10 tnum">
                      MOQ {firstVariant.moqPacks} {firstVariant.packLabel === "1 Pc" ? "pcs" : ""}
                    </Badge>
                  )}
                </div>
                <div className="mt-0.5 truncate text-14 font-semibold text-[var(--ink)] group-hover:text-[var(--accent)]">
                  {product.name}
                </div>
                {firstVariant && (
                  <div className="mt-1 flex items-baseline gap-2 text-12">
                    <span className="font-semibold tnum text-[var(--ink)]">
                      {formatCurrency(firstVariant.baseBuyerPrice)}/{firstVariant.packLabel === "1 Pc" ? "pc" : "box"}
                    </span>
                    {hasSlab && (
                      <span className="font-semibold tnum text-[var(--sig-ok-fg)]">
                        Slab {formatCurrency(lowestSlab)}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <ArrowRight
                size={15}
                className="shrink-0 text-[var(--muted)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--accent)]"
              />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
