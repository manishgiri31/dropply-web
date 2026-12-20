"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingCart, ClipboardList, FileText, IndianRupee } from "lucide-react";
import { BuyerShell } from "@/components/buyer/buyer-shell";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatCurrency, formatDate } from "@/lib/utils";

interface OrderRow {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMode: string;
  grandTotal: number;
  createdAt: string;
}

export default function BuyerDashboardPage() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [dues, setDues] = useState(0);

  useEffect(() => {
    Promise.all([
      fetch("/api/orders").then((r) => (r.ok ? r.json() : { orders: [] })),
      fetch("/api/buyer/account").then((r) => (r.ok ? r.json() : null)),
    ]).then(([oData, bData]) => {
      setOrders(oData.orders || []);
      setDues(bData?.buyer?.outstandingDues || 0);
    });
  }, []);

  const totalSpend = orders.reduce((s, o) => s + o.grandTotal, 0);

  return (
    <BuyerShell activeKey="dashboard">
      <PageHeader
        title="B2B Trade Overview"
        description="Monitor carton orders, GST tax invoices, Shiprocket AWBs, and trade dues."
        actions={
          <div className="flex gap-2">
            <Link href="/products">
              <Button variant="secondary">Add SKUs</Button>
            </Link>
            <Link href="/buyer/checkout">
              <Button>Proceed to Checkout</Button>
            </Link>
          </div>
        }
      />

      <StatGrid>
        <StatCard label="Total Orders" value={orders.length} icon={ClipboardList} />
        <StatCard label="Total Trade Volume" value={formatCurrency(totalSpend)} icon={IndianRupee} />
        <StatCard
          label="Pending Dispatches"
          value={orders.filter((o) => ["CONFIRMED", "PROCESSING", "PARTIALLY_SHIPPED"].includes(o.status)).length}
          icon={ShoppingCart}
        />
        <StatCard label="Previous Dues" value={formatCurrency(dues)} icon={FileText} />
      </StatGrid>

      <Card className="mt-6 p-5">
        <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-900">
            Recent Wholesale Orders
          </h2>
          <Link href="/buyer/orders" className="text-xs font-semibold underline text-neutral-700">
            View All Orders
          </Link>
        </div>
        <div className="mt-3 divide-y divide-neutral-100">
          {orders.slice(0, 8).map((o) => (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div>
                <Link href={`/buyer/orders/${o.id}`} className="font-mono font-semibold text-neutral-900 hover:underline">
                  {o.orderNumber}
                </Link>
                <div className="text-xs text-neutral-500">
                  {formatDate(o.createdAt)} · {o.paymentMode}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge domain="order" status={o.status} />
                <StatusBadge domain="payment" status={o.paymentStatus} />
                <span className="font-mono font-semibold text-neutral-900">
                  {formatCurrency(o.grandTotal)}
                </span>
              </div>
            </div>
          ))}
          {orders.length === 0 && (
            <p className="py-8 text-center text-sm text-neutral-500">
              No orders placed yet.{" "}
              <Link href="/products" className="underline text-neutral-900">
                Browse wholesale building materials
              </Link>
              .
            </p>
          )}
        </div>
      </Card>
    </BuyerShell>
  );
}
