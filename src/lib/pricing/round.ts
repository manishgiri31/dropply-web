/**
 * Rounds a rupee amount cleanly to 2 decimal places (paise precision),
 * using Number.EPSILON to guard against IEEE-754 floating-point edge cases.
 */
export function roundToPaise(val: number): number {
  if (!Number.isFinite(val)) {
    throw new Error(`Invalid monetary value: ${val}`);
  }
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

/**
 * Formats a rupee number for Indian locale display (e.g., ₹1,24,500.00).
 */
export function formatInr(val: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(roundToPaise(val));
}
