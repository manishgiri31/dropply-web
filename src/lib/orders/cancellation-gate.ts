import { prisma } from "@/lib/prisma";
import { computeFullCancelWithRefund } from "@/lib/schemes/adjustment";
import {
  calculateCancellationAmounts,
  evaluateOrderCancellation,
  type CancellationStage,
} from "./cancellation";
import { getCancellationPolicy, getCarrierStaleDays } from "./cancellation-policy";

const POST_PICKUP_STATUSES = new Set([
  "PICKED_UP",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "FAILED_DELIVERY",
  "RTO_INITIATED",
  "RTO_DELIVERED",
]);

export const BUYER_POST_SHIP_BLOCK_MESSAGE =
  "One or more sub-orders have already been picked up by Shiprocket. Please contact Dropply support to request post-dispatch cancellation.";

export type CancellationQuotePayload =
  | {
      allowed: true;
      stage: CancellationStage;
      chargePercent: number;
      chargeAmount: number;
      schemeAdjustmentAmount: number;
      grandTotal: number;
      amountPaid: number;
      refundAmount: number;
      waived: boolean;
      carrierStatus?: string;
    }
  | { allowed: false; grandTotal: number; amountPaid: number; reason: string };

export async function buildCancellationQuote(
  orderId: string,
  isBuyerActor: boolean
): Promise<CancellationQuotePayload> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      subOrders: {
        select: { status: true, waybill: true, dispatchedAt: true, createdAt: true },
      },
      schemeRedemption: { select: { itemsValue: true } },
    },
  });

  if (!order) {
    return { allowed: false, grandTotal: 0, amountPaid: 0, reason: "Order not found" };
  }

  const policy = await getCancellationPolicy();
  const staleDays = await getCarrierStaleDays();
  const now = Date.now();

  const hasShippedSubOrder = order.subOrders.some(
    (s) =>
      POST_PICKUP_STATUSES.has(s.status) ||
      Boolean(
        s.waybill &&
          (now - s.createdAt.getTime()) / (24 * 60 * 60 * 1000) > staleDays
      )
  );

  const evalResult = evaluateOrderCancellation({
    status: order.status,
    subOrdersCount: order.subOrders.length,
    hasShippedSubOrder,
    preShipChargePercent: policy.preShipChargePercent,
    postShipChargePercent: policy.postShipChargePercent,
  });

  if (!evalResult.ok) {
    return {
      allowed: false,
      grandTotal: order.grandTotal,
      amountPaid: order.amountPaid,
      reason: evalResult.error,
    };
  }

  if (isBuyerActor && evalResult.stage === "POST_SHIP") {
    return {
      allowed: false,
      grandTotal: order.grandTotal,
      amountPaid: order.amountPaid,
      reason: BUYER_POST_SHIP_BLOCK_MESSAGE,
    };
  }

  const amounts = calculateCancellationAmounts({
    feePercent: evalResult.feePercent,
    amountPaid: order.amountPaid,
  });

  const schemeCalc = computeFullCancelWithRefund({
    amountPaid: order.amountPaid,
    feeAmount: amounts.feeAmount,
    isDispatched: hasShippedSubOrder,
    schemeItemsValue: order.schemeRedemption?.itemsValue ?? 0,
  });

  return {
    allowed: true,
    stage: evalResult.stage,
    chargePercent: amounts.feePercent,
    chargeAmount: amounts.feeAmount,
    schemeAdjustmentAmount: schemeCalc.schemeAdjustmentAmount,
    grandTotal: order.grandTotal,
    amountPaid: order.amountPaid,
    refundAmount: schemeCalc.refundAmount,
    waived: amounts.waived,
  };
}
