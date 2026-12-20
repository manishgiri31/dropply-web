import { roundToPaise } from "./round";

export interface ShippingPackageLine {
  weightGrams: number;
  lengthCm: number;
  breadthCm: number;
  heightCm: number;
  packsQty: number;
}

/**
 * Computes chargeable weight (max of dead weight and volumetric weight / 5000)
 * across all cartons in grams and returns an estimated B2B surface shipping fee.
 * Free local/bulk discount can be layered later via Settings.
 */
export function estimateB2BShipping(
  lines: ShippingPackageLine[],
  placeOfSupply: string
): {
  totalDeadWeightKg: number;
  totalChargeableWeightKg: number;
  shippingCost: number;
} {
  let deadGrams = 0;
  let volGrams = 0;

  for (const line of lines) {
    deadGrams += line.weightGrams * line.packsQty;
    const singleVolKg =
      (line.lengthCm * line.breadthCm * line.heightCm) / 5000;
    volGrams += Math.round(singleVolKg * 1000) * line.packsQty;
  }

  const totalDeadWeightKg = roundToPaise(deadGrams / 1000);
  const chargeableGrams = Math.max(deadGrams, volGrams);
  const totalChargeableWeightKg = roundToPaise(chargeableGrams / 1000);

  if (chargeableGrams === 0) {
    return { totalDeadWeightKg: 0, totalChargeableWeightKg: 0, shippingCost: 0 };
  }

  const billableKg = Math.max(1, Math.ceil(chargeableGrams / 1000));
  const isHaryana = placeOfSupply.trim().padStart(2, "0") === "06";
  // Base B2B surface freight: ₹35/kg intra-Haryana, ₹48/kg inter-state, min ₹90
  const perKgRate = isHaryana ? 35 : 48;
  const shippingCost = roundToPaise(Math.max(90, billableKg * perKgRate));

  return {
    totalDeadWeightKg,
    totalChargeableWeightKg,
    shippingCost,
  };
}
