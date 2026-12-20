import { baseTemplate } from "./base";

export function buyerApprovedTemplate(firmName: string, gstNumber?: string | null): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://dropply.in";
  return baseTemplate(
    "B2B Buyer Account Approved — Dropply",
    `
    <h1 class="title">Trade Account Activated</h1>
    <p class="text">Your buyer firm <strong>${firmName}</strong> ${gstNumber ? `(GSTIN: ${gstNumber})` : ""} is verified and active on Dropply.</p>
    <p class="text">You now have access to carton volume slab discounts, GST Tax Invoices, and pan-India Shiprocket dispatch tracking.</p>
    <a class="btn" href="${appUrl}/products">Browse Wholesale Catalog</a>
    `
  );
}
