import { describe, expect, it } from "vitest";
import { splitGstByPlaceOfSupply } from "./gst-split";
import { amountInWordsInr } from "./amount-in-words";

describe("Dropply Haryana 06 GST Split Engine", () => {
  it("splits intra-state Haryana (06 -> 06) equally into CGST + SGST", () => {
    const res = splitGstByPlaceOfSupply(1800.01, "06", "06");
    expect(res.isIntraState).toBe(true);
    expect(res.igstAmount).toBe(0);
    expect(res.cgstAmount + res.sgstAmount).toBe(1800.01);
  });

  it("assigns full IGST for inter-state dispatch (06 -> 07 Delhi)", () => {
    const res = splitGstByPlaceOfSupply(2450.5, "7", "06");
    expect(res.isIntraState).toBe(false);
    expect(res.placeOfSupply).toBe("07");
    expect(res.cgstAmount).toBe(0);
    expect(res.sgstAmount).toBe(0);
    expect(res.igstAmount).toBe(2450.5);
  });

  it("renders INR currency amounts in words", () => {
    const words = amountInWordsInr(12500);
    expect(words).toContain("Twelve Thousand");
    expect(words).toContain("Five Hundred");
  });
});
