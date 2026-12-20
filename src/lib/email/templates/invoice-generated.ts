import { baseTemplate } from "./base";

export function invoiceGeneratedTemplate(params: {
  invoiceNumber: string;
  orderNumber: string;
  grandTotal: number;
}): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://dropply.in";
  return baseTemplate(
    `GST Invoice ${params.invoiceNumber} — Dropply`,
    `
    <h1 class="title">GST Tax Invoice Issued</h1>
    <p class="text">Tax Invoice <strong>${params.invoiceNumber}</strong> for Order <strong>${params.orderNumber}</strong> (Total: Rs. ${params.grandTotal.toLocaleString("en-IN")}) has been generated.</p>
    <a class="btn" href="${appUrl}/buyer/invoices">Download GST Invoice PDF</a>
    `
  );
}
