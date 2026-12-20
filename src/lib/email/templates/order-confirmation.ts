import { baseTemplate } from "./base";

export function orderConfirmationTemplate(params: {
  orderNumber: string;
  firmName: string;
  grandTotal: number;
  amountPaid: number;
  paymentMode: string;
}): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://dropply.in";
  return baseTemplate(
    `Order ${params.orderNumber} Confirmed — Dropply`,
    `
    <h1 class="title">Order Confirmed: ${params.orderNumber}</h1>
    <p class="text">Hi ${params.firmName},</p>
    <p class="text">Your wholesale order <strong>${params.orderNumber}</strong> is confirmed and routed to verified factory dispatch warehouses.</p>
    <hr class="divider"/>
    <p class="text">
      <strong>Payment Mode:</strong> ${params.paymentMode}<br/>
      <strong>Invoice Total:</strong> Rs. ${params.grandTotal.toLocaleString("en-IN")}<br/>
      <strong>Amount Paid:</strong> Rs. ${params.amountPaid.toLocaleString("en-IN")}
    </p>
    <a class="btn" href="${appUrl}/buyer/orders">View Order &amp; Track</a>
    `
  );
}
