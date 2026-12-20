import { describe, expect, it } from "vitest";
import {
  resolveSlabPrice,
  generateDefaultMarginPricing,
} from "./slab";
import { roundToPaise } from "./round";

describe("Dropply Box Variant Slab Pricing", () => {
  const variant = { moqPacks: 2, baseBuyerPrice: 1200 };
  const slabs = [
    { minPacks: 2, maxPacks: 4, buyerUnitPrice: 1200 },
    { minPacks: 5, maxPacks: 19, buyerUnitPrice: 1120 },
    { minPacks: 20, maxPacks: null, buyerUnitPrice: 1050 },
  ];

  it("rejects quantities below MOQ", () => {
    expect(() => resolveSlabPrice(variant, slabs, 1)).toThrow(/Minimum order quantity/);
  });

  it("rejects non-multiples of MOQ", () => {
    expect(() => resolveSlabPrice(variant, slabs, 3)).toThrow(/multiple of MOQ/);
  });

  it("selects middle slab (5-19 boxes) when ordering 6 packs", () => {
    const res = resolveSlabPrice(variant, slabs, 6);
    expect(res.buyerUnitPrice).toBe(1120);
    expect(res.savingsPerPack).toBe(80);
  });

  it("selects highest slab (20+ boxes) when ordering 24 packs", () => {
    const res = resolveSlabPrice(variant, slabs, 24);
    expect(res.buyerUnitPrice).toBe(1050);
    expect(res.tierLabel).toBe("20+ Boxes");
  });

  it("generates monotonic 1-4 / 5-19 / 20+ slabs from supplier price", () => {
    const generated = generateDefaultMarginPricing(1000, 12);
    expect(generated.baseBuyerPrice).toBe(1120);
    expect(generated.slabs).toHaveLength(3);
    expect(generated.slabs[0].buyerUnitPrice).toBeGreaterThan(generated.slabs[1].buyerUnitPrice);
    expect(generated.slabs[1].buyerUnitPrice).toBeGreaterThan(generated.slabs[2].buyerUnitPrice);
  });

  it("rounds floating paise cleanly", () => {
    expect(roundToPaise(100.125)).toBe(100.13);
    expect(roundToPaise(100.124)).toBe(100.12);
  });
});
