import { prisma } from "@/lib/db/prisma";

export const CANCELLATION_POLICY_ID = "singleton";

export const DEFAULT_CANCELLATION_POLICY = {
  preShipChargePercent: 2.0,
  postShipChargePercent: 20.0,
};

export async function getCancellationPolicy() {
  const row = await prisma.cancellationPolicy.findUnique({
    where: { id: CANCELLATION_POLICY_ID },
  });
  if (!row) return DEFAULT_CANCELLATION_POLICY;
  return {
    preShipChargePercent: row.preShipChargePercent,
    postShipChargePercent: row.postShipChargePercent,
  };
}

export const CARRIER_STALE_DAYS_SETTING_KEY = "cancellation.carrierStaleDays";
export const DEFAULT_CARRIER_STALE_DAYS = 3;

export async function getCarrierStaleDays(): Promise<number> {
  const row = await prisma.setting.findUnique({
    where: { key: CARRIER_STALE_DAYS_SETTING_KEY },
  });
  const parsed = row ? Number(row.value) : NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_CARRIER_STALE_DAYS;
}
