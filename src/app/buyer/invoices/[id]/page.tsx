"use client";

import { useEffect, useState, use } from "react";
import { BuyerShell } from "@/components/buyer/buyer-shell";
import { InvoiceView, type DropplyInvoiceViewData } from "@/components/invoice/invoice-view";

export default function BuyerInvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [invoiceData, setInvoiceData] = useState<DropplyInvoiceViewData | null>(null);

  useEffect(() => {
    fetch("/api/orders")
      .then((r) => (r.ok ? r.json() : { orders: [] }))
      .then((d) => {
        const order = (d.orders || []).find(
          (o: { invoice?: { id: string } }) => o.invoice?.id === id
        );
        if (!order || !order.invoice) return;
        setInvoiceData({
          invoiceNumber: order.invoice.invoiceNumber,
          issuedAt: order.invoice.issuedAt,
          orderNumber: order.orderNumber,
          sellerGstin: order.invoice.sellerGstin,
          buyerFirmName: order.shippingName,
          buyerGstin: order.invoice.buyerGstin || null,
          shippingAddress: order.shippingAddress,
          shippingCity: order.shippingCity,
          shippingState: order.shippingState,
          shippingPincode: order.shippingPincode,
          placeOfSupply: order.placeOfSupply,
          subtotal: order.subtotal,
          cgstAmount: order.cgstAmount,
          sgstAmount: order.sgstAmount,
          igstAmount: order.igstAmount,
          shippingCost: order.shippingCost,
          grandTotal: order.grandTotal,
          paymentMode: order.paymentMode,
          paymentStatus: order.paymentStatus,
          amountPaid: order.amountPaid,
          amountDue: order.amountDue,
          buyerPhone: order.shippingPhone,
          items: order.items || [],
        });
      });
  }, [id]);

  return (
    <BuyerShell activeKey="invoices">
      {!invoiceData ? (
        <div className="py-12 text-sm text-neutral-500">Loading A4 GST Invoice...</div>
      ) : (
        <InvoiceView invoice={invoiceData} />
      )}
    </BuyerShell>
  );
}
