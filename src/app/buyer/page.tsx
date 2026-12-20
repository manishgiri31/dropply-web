"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ClipboardList,
  ShoppingCart,
  FileText,
  IndianRupee,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { PortalSidebar, type PortalNavItem } from "@/components/layout/portal-sidebar";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { DataTable, type DataTableRow } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/field";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  ConfirmDialog,
} from "@/components/ui/dialog";
import {
  InvoiceView,
  type DropplyInvoiceViewData,
} from "@/components/invoice/invoice-view";
import { toast } from "@/components/ui/toast";
import { formatCurrency, formatDate } from "@/lib/utils";

interface BuyerMe {
  firmName: string;
  gstNumber: string | null;
  gstVerified: boolean;
  gstVerificationStatus: string;
  stateCode: string;
}

interface BuyerOrder {
  id: string;
  orderNumber: string;
  status: string;
  paymentMode: string;
  paymentStatus: string;
  subtotal: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  shippingCost: number;
  grandTotal: number;
  amountPaid: number;
  amountDue: number;
  shippingAddress: string;
  shippingCity: string;
  shippingState: string;
  shippingPincode: string;
  shippingPhone: string;
  placeOfSupply: string;
  createdAt: string;
  items: Array<{
    id: string;
    productName: string;
    packLabel: string;
    hsnCode: string;
    packsQty: number;
    buyerUnitPrice: number;
    gstRate: number;
    lineSubtotal: number;
    lineGstAmount: number;
    lineTotal: number;
  }>;
  subOrders: Array<{
    id: string;
    subOrderNumber: string;
    status: string;
    waybill: string | null;
    courierName: string | null;
    trackingUrl: string | null;
  }>;
  invoice: {
    invoiceNumber: string;
    sellerGstin: string;
    buyerGstin: string | null;
    issuedAt: string;
  } | null;
}

export default function BuyerDashboardPage() {
  const [buyer, setBuyer] = useState<BuyerMe | null>(null);
  const [email, setEmail] = useState("");
  const [orders, setOrders] = useState<BuyerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [utrInputs, setUtrInputs] = useState<Record<string, string>>({});
  const [activeInvoice, setActiveInvoice] =
    useState<DropplyInvoiceViewData | null>(null);
  const [cancelOrderTarget, setCancelOrderTarget] = useState<BuyerOrder | null>(
    null
  );

  async function loadData() {
    setLoading(true);
    try {
      const [meRes, ordRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/orders"),
      ]);
      if (meRes.ok) {
        const meData = await meRes.json();
        setBuyer(meData.user?.buyerProfile ?? null);
        setEmail(meData.user?.email ?? "");
      }
      if (ordRes.ok) {
        const ordData = await ordRes.json();
        setOrders(ordData.orders ?? []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleCancelOrder(order: BuyerOrder) {
    const res = await fetch(`/api/orders/${order.id}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "Cancelled by buyer" }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error("Cancellation failed", data.error || "Unable to cancel order.");
    } else {
      toast.success(
        `Order ${order.orderNumber} cancelled`,
        data.cancellation?.refundAmount > 0
          ? `Refund initiated: ${formatCurrency(data.cancellation.refundAmount)}`
          : undefined
      );
      loadData();
    }
  }
  async function submitUtr(orderId: string) {
    const utrNumber = utrInputs[orderId]?.trim();
    if (!utrNumber) {
      toast.warning("Enter UTR", "Please enter your 12-digit UPI UTR reference.");
      return;
    }
    const res = await fetch("/api/payments/upi-submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, utrNumber }),
    });
    const data = await res.json();
    if (res.ok) {
      toast.success("UTR submitted", "Awaiting Dropply Admin verification.");
      loadData();
    } else {
      toast.error("Submission failed", data.error || "Could not submit UTR.");
    }
  }

  const totalPaid = orders.reduce((s, o) => s + o.amountPaid, 0);
  const totalDue = orders.reduce((s, o) => s + o.amountDue, 0);
  const pendingUpiOrders = orders.filter(
    (o) => o.paymentStatus === "UNPAID" && o.paymentMode === "UPI_MANUAL"
  );

  const navItems: PortalNavItem[] = [
    { key: "orders", label: "My Orders & Invoices", icon: ClipboardList, badge: orders.length },
    { key: "cart", label: "Wholesale Cart", icon: ShoppingCart, href: "/buyer/cart" },
  ];

  const rows: DataTableRow[] = orders.map((order) => ({
    id: order.id,
    cells: {
      orderNumber: (
        <div>
          <span className="font-mono text-xs font-semibold text-mx-black">
            {order.orderNumber}
          </span>
          <div className="text-[11px] text-[var(--muted)]">
            {formatDate(order.createdAt)} · {order.items.length} line(s)
          </div>
        </div>
      ),
      status: <StatusBadge domain="order" value={order.status} />,
      payment: (
        <div className="flex flex-col gap-1">
          <StatusBadge domain="payment" value={order.paymentStatus} />
          <span className="font-mono text-[11px] text-[var(--muted)]">
            {order.paymentMode}
          </span>
        </div>
      ),
      tracking:
        order.subOrders.length === 0 ? (
          <span className="text-xs text-[var(--muted)]">Awaiting confirmation</span>
        ) : (
          <div className="space-y-1 text-xs">
            {order.subOrders.map((s) => (
              <div key={s.id} className="flex items-center gap-1.5">
                <StatusBadge domain="fulfillment" value={s.status} iconless />
                {s.waybill && (
                  <span className="font-mono text-[11px] text-[var(--muted)]">
                    {s.waybill}
                  </span>
                )}
                {s.trackingUrl && (
                  <a
                    href={s.trackingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-mx-red hover:underline"
                    aria-label="Track shipment"
                  >
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>
            ))}
          </div>
        ),
      total: (
        <div className="tnum text-right">
          <div className="font-semibold text-mx-black">
            {formatCurrency(order.grandTotal)}
          </div>
          {order.amountDue > 0 && (
            <div className="text-[11px] text-[var(--sig-danger-fg)]">
              Due: {formatCurrency(order.amountDue)}
            </div>
          )}
        </div>
      ),
    },
    actions: (
      <div className="flex items-center justify-end gap-2">
        {order.invoice && buyer && (
          <Button
            variant="secondary"
            size="xs"
            icon={<FileText size={13} />}
            onClick={() =>
              setActiveInvoice({
                invoiceNumber: order.invoice!.invoiceNumber,
                issuedAt: order.invoice!.issuedAt,
                orderNumber: order.orderNumber,
                sellerGstin: order.invoice!.sellerGstin,
                buyerFirmName: buyer.firmName,
                buyerGstin: order.invoice!.buyerGstin,
                buyerPhone: order.shippingPhone,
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
                items: order.items,
              })
            }
          >
            Tax Invoice
          </Button>
        )}
        {["PENDING", "CONFIRMED", "PROCESSING"].includes(order.status) && (
          <Button
            variant="danger"
            size="xs"
            onClick={() => setCancelOrderTarget(order)}
          >
            Cancel
          </Button>
        )}
      </div>
    ),
  }));

  return (
    <div className="mx-seller min-h-screen bg-[#F5F5F7]">
      <PortalSidebar
        portalTitle="Buyer Portal"
        roleLabel="B2B Buyer"
        userName={buyer?.firmName || "Buyer Account"}
        userSub={buyer?.gstNumber || email}
        items={navItems}
        activeKey="orders"
      />

      <main className="md:ml-64 px-4 py-8 md:px-8">
        <PageHeader
          eyebrow="BUYER WORKSPACE"
          title={buyer?.firmName || "Buyer Orders & Invoices"}
          description={
            <span className="flex flex-wrap items-center gap-2 text-xs">
              <span>GSTIN: {buyer?.gstNumber || "Unregistered"}</span>
              <span>·</span>
              <StatusBadge domain="gst" value={buyer?.gstVerificationStatus} />
              <span>·</span>
              <span>Place of Supply: State {buyer?.stateCode || "06"}</span>
            </span>
          }
          actions={
            <div className="flex gap-2">
              <Button asChild variant="secondary" size="sm">
                <Link href="/buyer/cart">Open Cart</Link>
              </Button>
              <Button asChild variant="brand" size="sm">
                <Link href="/products">Browse Catalog</Link>
              </Button>
            </div>
          }
        />

        <StatGrid className="mb-8">
          <StatCard
            label="Total Orders"
            value={orders.length}
            icon={ClipboardList}
            tone="info"
          />
          <StatCard
            label="Total Paid"
            value={formatCurrency(totalPaid)}
            icon={CheckCircle2}
            tone="ok"
          />
          <StatCard
            label="Balance Due"
            value={formatCurrency(totalDue)}
            icon={IndianRupee}
            tone={totalDue > 0 ? "warn" : "neutral"}
          />
          <StatCard
            label="Tax Invoices"
            value={orders.filter((o) => Boolean(o.invoice)).length}
            icon={FileText}
            tone="neutral"
          />
        </StatGrid>

        {/* Pending Manual UPI UTR Submissions */}
        {pendingUpiOrders.length > 0 && (
          <div className="mb-6 space-y-3">
            {pendingUpiOrders.map((order) => (
              <Card key={order.id} pad="md">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-mx-black">
                      Complete UPI Payment for{" "}
                      <span className="font-mono">{order.orderNumber}</span>
                    </p>
                    <p className="text-xs text-[var(--muted)]">
                      Transfer {formatCurrency(order.amountDue)} via UPI and enter your
                      12-digit UTR below for Admin verification.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="12-digit UTR number"
                      value={utrInputs[order.id] ?? ""}
                      onChange={(e) =>
                        setUtrInputs((prev) => ({
                          ...prev,
                          [order.id]: e.target.value,
                        }))
                      }
                      className="w-52 font-mono text-xs"
                    />
                    <Button
                      variant="brand"
                      size="sm"
                      onClick={() => submitUtr(order.id)}
                    >
                      Submit UTR
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        <DataTable
          loading={loading}
          caption="Buyer wholesale orders"
          columns={[
            { key: "orderNumber", header: "Order" },
            { key: "status", header: "Order Status" },
            { key: "payment", header: "Payment" },
            { key: "tracking", header: "Dropship Fulfillment", hideBelow: "md" },
            { key: "total", header: "Grand Total", align: "right", numeric: true },
          ]}
          rows={rows}
        />

        {/* A4 Invoice Modal */}
        <Dialog
          open={Boolean(activeInvoice)}
          onOpenChange={(open) => !open && setActiveInvoice(null)}
        >
          <DialogContent className="max-w-5xl">
            <DialogHeader>
              <DialogTitle>GST Tax Invoice — Dropply Enterprises</DialogTitle>
            </DialogHeader>
            {activeInvoice && <InvoiceView invoice={activeInvoice} />}
          </DialogContent>
        </Dialog>

        <ConfirmDialog
          open={Boolean(cancelOrderTarget)}
          onOpenChange={(open) => !open && setCancelOrderTarget(null)}
          title={`Cancel order ${cancelOrderTarget?.orderNumber ?? ""}?`}
          description="Pre-ship cancellations incur a 2% processing fee on paid amount (if any) and automatically restore variant stock and cancel any manifested Shiprocket AWB."
          confirmLabel="Cancel Order"
          confirmVariant="danger"
          onConfirm={async () => {
            const target = cancelOrderTarget;
            setCancelOrderTarget(null);
            if (target) await handleCancelOrder(target);
          }}
        />
      </main>
    </div>
  );
}
