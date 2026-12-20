import { roundToPaise } from "@/lib/pricing/round";

/**
 * Computes cancellation refund after deducting cancellation fee and
 * post-dispatch scheme benefit clawback (when free scheme goods have already
 * left the warehouse). Any unrecovered balance becomes Buyer.outstandingDues.
 */
export function computeFullCancelWithRefund(params: {
  amountPaid: number;
  feeAmount: number;
  isDispatched: boolean;
  schemeItemsValue: number;
}): {
  schemeAdjustmentAmount: number;
  refundAmount: number;
  shortfallDues: number;
} {
  const schemeAdjustmentAmount = params.isDispatched
    ? roundToPaise(params.schemeItemsValue)
    : 0;
  const remainingAfterFee = Math.max(0, params.amountPaid - params.feeAmount);
  const net = remainingAfterFee - schemeAdjustmentAmount;

  return {
    schemeAdjustmentAmount,
    refundAmount: roundToPaise(Math.max(0, net)),
    shortfallDues: net < 0 ? roundToPaise(Math.abs(net)) : 0,
  };
}
