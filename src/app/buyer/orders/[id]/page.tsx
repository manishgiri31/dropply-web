"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { BuyerShell } from "@/components/buyer/buyer-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { toast } from "@/components/ui/toast";
import { formatCurrency, formatDate } from "@/lib/utils";

interface OrderDetail {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMode: string;
  subtotal: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  shippingCost: number;
  grandTotal: number;
  amountPaid: number;
  amountDue: number;
  shippingName: string;
  shippingAddress: string;
  shippingCity: string;
  shippingState: string;
  shippingPincode: string;
  createdAt: string;
  items: { id: string; productName: string; packLabel: string; hsnCode: string; packsQty: number; buyerUnitPrice: number; lineTotal: number }[];
  subOrders: { id: string; subOrderNumber: string; status: string; waybill: string | null }[];
  invoice: { id: string; invoiceNumber: string } | null;
}

export default function BuyerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    fetch(`/api/orders/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setOrder(d?.order || null));
  }, [id]);

  async function handleCancelOrder() {
    setCancelling(true);
    try {
      const preview = await fetch(`/api/orders/${id}/cancellation-preview`).then((r) => r.json());
      if (!preview.allowed) {
        toast.error("Cannot cancel online", preview.reason);
        return;
      }
      const res = await fetch(`/api/orders/${id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Buyer requested cancellation" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Cancellation failed", data.error || "Unable to cancel");
        return;
      }
      toast.success("Order Cancelled", `Refund estimate: ${formatCurrency(preview.refundAmount)}`);
      const refreshed = await fetch(`/api/orders/${id}`).then((r) => r.json());
      setOrder(refreshed.order);
    } finally {
      setCancelling(false);
    }
  }

  return (
    <BuyerShell activeKey="orders">
      {!order ? (
        <div className="py-12 text-sm text-neutral-500">Loading order details...</div>
      ) : (
        <>
          <PageHeader
            title={`Order ${order.orderNumber}`}
            description={`Placed on ${formatDate(order.createdAt)} · ${order.shippingCity}, ${order.shippingState}`}
            actions={
              <div className="flex flex-wrap gap-2">
                {order.invoice && (
                  <Link href={`/buyer/invoices/${order.invoice.id}`}>
                    <Button variant="secondary">View GST Invoice</Button>
                  </Link>
                )}
                <Link href={`/buyer/orders/${order.id}/tracking`}>
                  <Button variant="secondary">Track Dispatch</Button>
                </Link>
                {order.status !== "CANCELLED" && order.status !== "DELIVERED" && (
                  <Button variant="danger" onClick={handleCancelOrder} disabled={cancelling}>
                    {cancelling ? "Checking Carrier..." : "Cancel Order"}
                  </Button>
                )}
              </div>
            }
          />

          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <div className="space-y-6">
              <Card className="p-5">
                <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-900">
                  Order Line Items
                </h2>
                <div className="mt-4 divide-y divide-neutral-100 text-sm">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between py-3">
                      <div>
                        <div className="font-semibold text-neutral-900">{item.productName}</div>
                        <div className="text-xs font-mono text-neutral-500">
                          {item.packLabel} · HSN {item.hsnCode} · {item.packsQty} boxes × {formatCurrency(item.buyerUnitPrice)}
                        </div>
                      </div>
                      <span className="font-mono font-semibold text-neutral-900">
                        {formatCurrency(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-5">
                <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-900">
                  Supplier Dispatches
                </h2>
                <div className="mt-3 space-y-2">
                  {order.subOrders.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between rounded border border-neutral-200 p-3 text-xs"
                    >
                      <div>
                        <span className="font-mono font-semibold text-neutral-900">
                          {sub.subOrderNumber}
                        </span>
                        {sub.waybill && (
                          <span className="ml-2 font-mono text-neutral-600">
                            AWB: {sub.waybill}
                          </span>
                        )}
                      </div>
                      <StatusBadge domain="fulfillment" status={sub.status} />
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            <Card className="h-fit p-5 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-600">Order Status</span>
                <StatusBadge domain="order" status={order.status} />
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600">Payment</span>
                <StatusBadge domain="payment" status={order.paymentStatus} />
              </div>
              <hr className="border-neutral-200" />
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono">{formatCurrency(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-xs text-neutral-600">
                <span>GST Total</span>
                <span className="font-mono">
                  {formatCurrency(order.cgstAmount + order.sgstAmount + order.igstAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="font-mono">{formatCurrency(order.shippingCost)}</span>
              </div>
              <div className="flex justify-between font-bold text-neutral-900">
                <span>Grand Total</span>
                <span className="font-mono">{formatCurrency(order.grandTotal)}</span>
              </div>
              <div className="flex justify-between text-xs text-emerald-700">
                <span>Paid</span>
                <span className="font-mono">{formatCurrency(order.amountPaid)}</span>
              </div>
              <div className="flex justify-between text-xs text-amber-700">
                <span>Balance Due</span>
                <span className="font-mono">{formatCurrency(order.amountDue)}</span>
              </div>
            </Card>
          </div>
        </>
      )}
    </BuyerShell>
  );
}
