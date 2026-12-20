import { baseTemplate } from "./base";

export function shipmentDispatchedTemplate(params: {
  orderNumber: string;
  subOrderNumber: string;
  waybill: string;
  trackingUrl: string;
}): string {
  return baseTemplate(
    `Dispatched: AWB ${params.waybill} — Dropply`,
    `
    <h1 class="title">Shipment Dispatched via Shiprocket</h1>
    <p class="text">Sub-order <strong>${params.subOrderNumber}</strong> (Order ${params.orderNumber}) has been manifested and scheduled for pickup.</p>
    <div class="otp-box">
      <div class="otp" style="font-size:24px;letter-spacing:3px">${params.waybill}</div>
      <div class="otp-label">Shiprocket AWB Tracking Number</div>
    </div>
    <a class="btn" href="${params.trackingUrl}">Track Live Shipment</a>
    `
  );
}
