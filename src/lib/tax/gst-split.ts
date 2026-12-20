import { roundToPaise } from "@/lib/pricing/round";

export const DEFAULT_SELLER_STATE_CODE = "06"; // Haryana

export interface GstSplitResult {
  placeOfSupply: string;
  sellerStateCode: string;
  isIntraState: boolean;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  gstAmount: number;
}

/**
 * Splits total GST amount into CGST + SGST (intra-state Haryana 06 === 06)
 * or IGST (inter-state), preserving exact paise parity (`cgst + sgst === gstAmount`).
 */
export function splitGstByPlaceOfSupply(
  gstAmount: number,
  placeOfSupply: string,
  sellerStateCode = DEFAULT_SELLER_STATE_CODE
): GstSplitResult {
  const totalGst = roundToPaise(gstAmount);
  const normalizedSupply = placeOfSupply.trim().padStart(2, "0");
  const normalizedSeller = sellerStateCode.trim().padStart(2, "0");
  const isIntraState = normalizedSupply === normalizedSeller;

  if (isIntraState) {
    const cgstAmount = roundToPaise(totalGst / 2);
    const sgstAmount = roundToPaise(totalGst - cgstAmount);
    return {
      placeOfSupply: normalizedSupply,
      sellerStateCode: normalizedSeller,
      isIntraState: true,
      cgstAmount,
      sgstAmount,
      igstAmount: 0,
      gstAmount: totalGst,
    };
  }

  return {
    placeOfSupply: normalizedSupply,
    sellerStateCode: normalizedSeller,
    isIntraState: false,
    cgstAmount: 0,
    sgstAmount: 0,
    igstAmount: totalGst,
    gstAmount: totalGst,
  };
}
