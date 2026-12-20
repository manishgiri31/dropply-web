import { roundToPaise } from "@/lib/pricing/round";

export type CancellationStage = "PRE_SHIP" | "POST_SHIP";

export const DEFAULT_CANCELLATION_POLICY = {
  preShipChargePercent: 2.0,
  postShipChargePercent: 20.0,
};

export function evaluateOrderCancellation(params: {
  status: string;
  subOrdersCount: number;
  hasShippedSubOrder: boolean;
  preShipChargePercent?: number;
  postShipChargePercent?: number;
}):
  | { ok: true; stage: CancellationStage; feePercent: number }
  | { ok: false; error: string } {
  if (params.status === "CANCELLED") {
    return { ok: false, error: "Order is already cancelled." };
  }
  if (params.status === "DELIVERED" || params.status === "RETURNED") {
    return {
      ok: false,
      error: "Delivered or returned orders cannot be cancelled online.",
    };
  }

  const stage: CancellationStage =
    params.status === "SHIPPED" || params.hasShippedSubOrder
      ? "POST_SHIP"
      : "PRE_SHIP";

  const prePct =
    params.preShipChargePercent ??
    DEFAULT_CANCELLATION_POLICY.preShipChargePercent;
  const postPct =
    params.postShipChargePercent ??
    DEFAULT_CANCELLATION_POLICY.postShipChargePercent;

  return {
    ok: true,
    stage,
    feePercent: stage === "PRE_SHIP" ? prePct : postPct,
  };
}

export function calculateCancellationAmounts(params: {
  feePercent: number;
  amountPaid: number;
}): {
  feePercent: number;
  feeAmount: number;
  refundAmount: number;
  waived: boolean;
} {
  const feeAmount = roundToPaise((params.amountPaid * params.feePercent) / 100);
  const refundAmount = roundToPaise(Math.max(0, params.amountPaid - feeAmount));
  return {
    feePercent: params.feePercent,
    feeAmount,
    refundAmount,
    waived: feeAmount === 0,
  };
}
