import { roundToPaise } from "./round";

export interface VariantPriceInput {
  id: string;
  moqPacks: number;
  baseBuyerPrice: number;
  supplierPrice: number;
}

export interface PricingSlabInput {
  minPacks: number;
  maxPacks: number | null;
  buyerUnitPrice: number;
}

export interface ResolvedSlabResult {
  buyerUnitPrice: number;
  baseBuyerPrice: number;
  tierLabel: string;
  savingsPerPack: number;
  savingsPercent: number;
}

/**
 * Validates MOQ and step multiples, then resolves the active quantity slab price
 * for a box/carton variant. Falls back to `variant.baseBuyerPrice`.
 */
export function resolveSlabPrice(
  variant: Pick<VariantPriceInput, "moqPacks" | "baseBuyerPrice">,
  slabs: PricingSlabInput[],
  packsQty: number
): ResolvedSlabResult {
  if (!Number.isInteger(packsQty) || packsQty < variant.moqPacks) {
    throw new Error(
      `Minimum order quantity is ${variant.moqPacks} pack(s). Requested: ${packsQty}`
    );
  }

  if (packsQty % variant.moqPacks !== 0) {
    throw new Error(
      `Quantity (${packsQty}) must be a multiple of MOQ (${variant.moqPacks} pack(s))`
    );
  }

  const sortedSlabs = [...slabs].sort((a, b) => a.minPacks - b.minPacks);
  const matched = sortedSlabs.find(
    (s) =>
      s.minPacks <= packsQty &&
      (s.maxPacks === null || packsQty <= s.maxPacks)
  );

  const buyerUnitPrice = roundToPaise(
    matched ? matched.buyerUnitPrice : variant.baseBuyerPrice
  );
  const baseBuyerPrice = roundToPaise(variant.baseBuyerPrice);
  const savingsPerPack = roundToPaise(Math.max(0, baseBuyerPrice - buyerUnitPrice));
  const savingsPercent =
    baseBuyerPrice > 0
      ? Math.round((savingsPerPack / baseBuyerPrice) * 100)
      : 0;

  const tierLabel = matched
    ? matched.maxPacks !== null
      ? `${matched.minPacks}–${matched.maxPacks} Boxes`
      : `${matched.minPacks}+ Boxes`
    : `Standard (${variant.moqPacks}+ Boxes)`;

  return {
    buyerUnitPrice,
    baseBuyerPrice,
    tierLabel,
    savingsPerPack,
    savingsPercent,
  };
}

export interface OrderLineComputationInput {
  variantId: string;
  supplierId: string;
  productName: string;
  packLabel: string;
  hsnCode: string;
  gstRate: number;
  packsQty: number;
  supplierUnitPrice: number;
  buyerUnitPrice: number;
}

export interface ComputedOrderLine extends OrderLineComputationInput {
  lineSubtotal: number;
  lineGstAmount: number;
  lineTotal: number;
  supplierLineSubtotal: number;
  supplierLineGstAmount: number;
  supplierLineTotal: number;
}

export interface ComputedOrderTotals {
  lines: ComputedOrderLine[];
  subtotal: number;
  gstAmount: number;
  linesGrandTotal: number;
}

/**
 * Computes tax-exclusive B2B line totals rounded to paise per line BEFORE summing,
 * guaranteeing zero penny-rounding drift between Order, OrderItem, and Invoice.
 */
export function computeOrderLines(
  items: OrderLineComputationInput[]
): ComputedOrderTotals {
  const lines: ComputedOrderLine[] = items.map((item) => {
    const lineSubtotal = roundToPaise(item.buyerUnitPrice * item.packsQty);
    const lineGstAmount = roundToPaise((lineSubtotal * item.gstRate) / 100);
    const lineTotal = roundToPaise(lineSubtotal + lineGstAmount);

    const supplierLineSubtotal = roundToPaise(
      item.supplierUnitPrice * item.packsQty
    );
    const supplierLineGstAmount = roundToPaise(
      (supplierLineSubtotal * item.gstRate) / 100
    );
    const supplierLineTotal = roundToPaise(
      supplierLineSubtotal + supplierLineGstAmount
    );

    return {
      ...item,
      supplierUnitPrice: roundToPaise(item.supplierUnitPrice),
      buyerUnitPrice: roundToPaise(item.buyerUnitPrice),
      lineSubtotal,
      lineGstAmount,
      lineTotal,
      supplierLineSubtotal,
      supplierLineGstAmount,
      supplierLineTotal,
    };
  });

  const subtotal = roundToPaise(
    lines.reduce((sum, l) => sum + l.lineSubtotal, 0)
  );
  const gstAmount = roundToPaise(
    lines.reduce((sum, l) => sum + l.lineGstAmount, 0)
  );
  const linesGrandTotal = roundToPaise(subtotal + gstAmount);

  return {
    lines,
    subtotal,
    gstAmount,
    linesGrandTotal,
  };
}

/**
 * Generates Dropply's default B2B wholesale price and 3 slab tiers from a supplier's
 * ex-GST price and default margin percentage:
 *  - 1-4 Boxes: full margin (baseBuyerPrice)
 *  - 5-19 Boxes: 4% volume discount off baseBuyerPrice
 *  - 20+ Boxes: 8% bulk carton discount off baseBuyerPrice (never below supplierPrice * 1.03)
 */
export function generateDefaultMarginPricing(
  supplierPrice: number,
  marginPercent = 12
): {
  baseBuyerPrice: number;
  slabs: Array<{ minPacks: number; maxPacks: number | null; buyerUnitPrice: number }>;
} {
  const safeSupplierPrice = roundToPaise(supplierPrice);
  const baseBuyerPrice = roundToPaise(
    safeSupplierPrice * (1 + marginPercent / 100)
  );
  const floorPrice = roundToPaise(safeSupplierPrice * 1.03);

  const tier5To19 = roundToPaise(Math.max(floorPrice, baseBuyerPrice * 0.96));
  const tier20Plus = roundToPaise(Math.max(floorPrice, baseBuyerPrice * 0.92));

  return {
    baseBuyerPrice,
    slabs: [
      { minPacks: 1, maxPacks: 4, buyerUnitPrice: baseBuyerPrice },
      { minPacks: 5, maxPacks: 19, buyerUnitPrice: tier5To19 },
      { minPacks: 20, maxPacks: null, buyerUnitPrice: tier20Plus },
    ],
  };
}
