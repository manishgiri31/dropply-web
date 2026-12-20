import { roundToPaise } from "@/lib/pricing/round";

export interface SchemeRuleInput {
  benefitPercent: number;
  minOrderValue: number;
  maxBenefitValue?: number | null;
}

export function computeSchemeBenefitPool(
  taxableSubtotal: number,
  scheme: SchemeRuleInput
): number {
  if (taxableSubtotal < scheme.minOrderValue) return 0;
  const raw = roundToPaise((taxableSubtotal * scheme.benefitPercent) / 100);
  if (scheme.maxBenefitValue !== null && scheme.maxBenefitValue !== undefined) {
    return Math.min(raw, roundToPaise(scheme.maxBenefitValue));
  }
  return raw;
}
