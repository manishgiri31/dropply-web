import Link from "next/link";
import { Package } from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export interface StorefrontProductCardData {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string | null;
  hsnCode: string;
  gstRate: number;
  material: string | null;
  finish: string | null;
  images: string[];
  category: { name: string; slug: string };
  supplier: { firmName: string; supplierCode: string };
  variants: Array<{
    id: string;
    variantSku: string;
    packLabel: string;
    sizeSpec: string | null;
    moqPacks: number;
    baseBuyerPrice: number;
    stockPacks: number;
    pricingSlabs: Array<{
      id: string;
      minPacks: number;
      maxPacks: number | null;
      buyerUnitPrice: number;
    }>;
  }>;
}

/**
 * DESIGN.md Utility Product Card:
 * Flat rounded-[18px] surface, 1px hairline border, zero chrome shadow,
 * single Action Blue (#0066cc) interactive link cue, MOQ & box-price badges.
 */
export function StoreProductCard({
  product,
  dark = false,
}: {
  product: StorefrontProductCardData;
  dark?: boolean;
}) {
  const firstVariant = product.variants[0];
  const lowestSlab =
    firstVariant?.pricingSlabs?.[firstVariant.pricingSlabs.length - 1]
      ?.buyerUnitPrice ??
    firstVariant?.baseBuyerPrice ??
    0;
  const hasBulkDiscount =
    firstVariant && lowestSlab < firstVariant.baseBuyerPrice;

  return (
    <Link
      href={`/products/${product.slug}`}
      className={cn(
        "group flex h-full flex-col rounded-[18px] border p-5 transition-colors duration-[var(--dur-1)]",
        dark
          ? "border-[#3a3a3d] bg-[var(--surface-tile-1)] text-white hover:border-[#515154]"
          : "border-[var(--border)] bg-white text-[var(--ink)] hover:border-[var(--border-strong)]"
      )}
    >
      {/* Square Product Image Plate */}
      <div
        className={cn(
          "relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-sm p-6",
          dark ? "bg-white" : "bg-[var(--surface-alt)]"
        )}
      >
        {product.images?.[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.images[0]}
            alt={product.name}
            className="h-full w-full object-contain transition-transform duration-[var(--dur-2)] group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-center">
            <Package
              size={36}
              strokeWidth={1.25}
              className="text-[var(--ink-muted)]"
            />
            <span className="mt-2 font-mono text-10 uppercase tracking-wide text-[var(--ink-muted)]">
              {product.sku}
            </span>
          </div>
        )}

        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1">
          <Badge variant="neutral" shape="rect" className="font-mono">
            HSN {product.hsnCode}
          </Badge>
        </div>
      </div>

      {/* Details */}
      <div className="mt-4 flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "truncate text-12",
              dark ? "text-[var(--ink-on-dark-muted)]" : "text-[var(--muted)]"
            )}
          >
            {product.category.name}
          </span>
          {firstVariant && (
            <Badge
              variant={dark ? "dark" : "accent"}
              shape="pill"
              className="shrink-0 tnum text-10 px-2 py-0.5"
            >
              MOQ {firstVariant.moqPacks}
            </Badge>
          )}
        </div>

        <h3
          className={cn(
            "mt-1.5 line-clamp-2 text-17 font-semibold leading-[1.24] tracking-body-tight transition-colors",
            dark
              ? "text-white group-hover:text-[var(--accent-on-dark)]"
              : "text-[var(--ink)] group-hover:text-[var(--accent)]"
          )}
        >
          {product.name}
        </h3>

        <p
          className={cn(
            "mt-1 truncate text-12",
            dark ? "text-[var(--ink-on-dark-muted)]" : "text-[var(--muted)]"
          )}
        >
          {[product.brand, product.material, product.finish]
            .filter(Boolean)
            .join(" · ") || `${product.gstRate}% GST`}
        </p>

        {/* Price & Slab Cue */}
        <div
          className={cn(
            "mt-auto border-t pt-3.5 mt-4",
            dark ? "border-[#3a3a3d]" : "border-[var(--border-soft)]"
          )}
        >
          {firstVariant ? (
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <p
                  className={cn(
                    "text-17 font-semibold tnum",
                    dark ? "text-white" : "text-[var(--ink)]"
                  )}
                >
                  {formatCurrency(firstVariant.baseBuyerPrice)}
                  <span
                    className={cn(
                      "ml-1 text-12 font-normal",
                      dark ? "text-[var(--ink-on-dark-muted)]" : "text-[var(--muted)]"
                    )}
                  >
                    / box
                  </span>
                </p>
                {hasBulkDiscount ? (
                  <p className="mt-0.5 text-12 font-semibold tnum text-[var(--sig-ok-fg)]">
                    Slab from {formatCurrency(lowestSlab)}/box
                  </p>
                ) : (
                  <p
                    className={cn(
                      "mt-0.5 text-12",
                      dark ? "text-[var(--ink-on-dark-muted)]" : "text-[var(--muted)]"
                    )}
                  >
                    + {product.gstRate}% GST
                  </p>
                )}
              </div>
              <span
                className={cn(
                  "shrink-0 text-12 font-semibold",
                  dark ? "text-[var(--accent-on-dark)]" : "text-[var(--accent)]"
                )}
              >
                View &rsaquo;
              </span>
            </div>
          ) : (
            <span
              className={cn(
                "text-14",
                dark ? "text-[var(--accent-on-dark)]" : "text-[var(--accent)]"
              )}
            >
              View specifications &rsaquo;
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
