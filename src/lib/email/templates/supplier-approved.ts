import { baseTemplate } from "./base";

export function supplierApprovedTemplate(firmName: string, supplierCode: string): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://dropply.in";
  return baseTemplate(
    "Supplier Account Approved — Dropply",
    `
    <h1 class="title">Welcome Dropshipping Partner</h1>
    <p class="text"><strong>${firmName}</strong> (Code: <code>${supplierCode}</code>) has been approved as an authorized building materials supplier on Dropply.</p>
    <p class="text">Next steps: Register your pickup warehouse pincode in Supplier Portal and start listing box/carton variants.</p>
    <a class="btn" href="${appUrl}/supplier">Go to Supplier Portal</a>
    `
  );
}
