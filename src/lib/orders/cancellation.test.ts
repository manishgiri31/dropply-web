import { describe, expect, it } from "vitest";
import {
  evaluateOrderCancellation,
  calculateCancellationAmounts,
} from "./cancellation";
import { computeFullCancelWithRefund } from "@/lib/schemes/adjustment";
import { computeSchemeBenefitPool } from "@/lib/schemes/pricing";

describe("Order Cancellation & Scheme Adjustment", () => {
  it("applies 2% pre-ship fee when no sub-order has shipped", () => {
    const evalRes = evaluateOrderCancellation({
      status: "CONFIRMED",
      subOrdersCount: 2,
      hasShippedSubOrder: false,
    });
    expect(evalRes).toEqual({ ok: true, stage: "PRE_SHIP", feePercent: 2 });

    const amounts = calculateCancellationAmounts({ feePercent: 2, amountPaid: 10000 });
    expect(amounts.feeAmount).toBe(200);
    expect(amounts.refundAmount).toBe(9800);
  });

  it("claws back dispatched scheme items into refund or shortfall dues", () => {
    const adj = computeFullCancelWithRefund({
      amountPaid: 5000,
      feeAmount: 1000,
      isDispatched: true,
      schemeItemsValue: 4500,
    });
    expect(adj.schemeAdjustmentAmount).toBe(4500);
    expect(adj.refundAmount).toBe(0);
    expect(adj.shortfallDues).toBe(500);
  });

  it("gates scheme eligibility by minimum order value", () => {
    const rule = { benefitPercent: 18, minOrderValue: 15000, maxBenefitValue: 5000 };
    expect(computeSchemeBenefitPool(14999, rule)).toBe(0);
    expect(computeSchemeBenefitPool(20000, rule)).toBe(3600);
    expect(computeSchemeBenefitPool(100000, rule)).toBe(5000);
  });
});
