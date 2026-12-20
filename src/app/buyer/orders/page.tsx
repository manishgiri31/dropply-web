"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BuyerShell } from "@/components/buyer/buyer-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";

interface OrderListItem {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMode: string;
  grandTotal: number;
  amountDue: number;
  createdAt: string;
  subOrders: { id: string; subOrderNumber: string; status: string; waybill: string | null }[];
}

export default function BuyerOrdersPage() {
  const [orders, setOrders] = useState<OrderListItem[]>([]);

  useEffect(() => {
    fetch("/api/orders")
      .then((r) => (r.ok ? r.json() : { orders: [] }))
      .then((d) => setOrders(d.orders || []));
  }, []);

  return (
    <BuyerShell activeKey="orders">
      <PageHeader
        title="Orders & Sub-Order Tracking"
        description="Track every multi-supplier dispatch, pay pending UPI orders, or download invoices."
      />
      <div className="space-y-4">
        {orders.map((order) => (
          <Card key={order.id} className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-base font-bold text-neutral-900">
                    {order.orderNumber}
                  </span>
                  <StatusBadge domain="order" status={order.status} />
                  <StatusBadge domain="payment" status={order.paymentStatus} />
                </div>
                <p className="mt-1 text-xs text-neutral-500">
                  Placed {formatDate(order.createdAt)} · {order.paymentMode} ·{" "}
                  {order.subOrders.length} factory shipment(s)
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-2 font-mono text-base font-bold text-neutral-900">
                  {formatCurrency(order.grandTotal)}
                </span>
                {order.paymentMode === "UPI_MANUAL" && order.paymentStatus !== "PAID" && (
                  <Link href={`/buyer/orders/${order.id}/pay-upi`}>
                    <Button size="sm">Pay UPI</Button>
                  </Link>
                )}
                <Link href={`/buyer/orders/${order.id}/tracking`}>
                  <Button size="sm" variant="secondary">Track AWB</Button>
                </Link>
                <Link href={`/buyer/orders/${order.id}`}>
                  <Button size="sm" variant="secondary">Details</Button>
                </Link>
              </div>
            </div>
          </Card>
        ))}
        {orders.length === 0 && (
          <Card className="p-10 text-center text-sm text-neutral-500">
            No orders found.
          </Card>
        )}
      </div>
    </BuyerShell>
  );
}
