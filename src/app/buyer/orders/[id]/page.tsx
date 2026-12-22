"use client";

import { useCallback, useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  FileText,
  LifeBuoy,
  MapPin,
  Package,
  QrCode,
  RotateCcw,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { BuyerShell } from "@/components/buyer/buyer-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { CheckmarkDraw, RevealSection } from "@/components/motion/creative-effects";
import { toast } from "@/components/ui/toast";
import { EASE_EXPO } from "@/lib/motion";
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
  items: {
    id: string;
    productName: string;
    packLabel: string;
    hsnCode: string;
    packsQty: number;
    buyerUnitPrice: number;
    lineTotal: number;
  }[];
  subOrders: {
    id: string;
    subOrderNumber: string;
    status: string;
    waybill: string | null;
    supplier?: { firmName: string; supplierCode: string };
  }[];
  payments?: Array<{
    id: string;
    status: string;
    razorpayPaymentId?: string | null;
    utrNumber?: string | null;
  }>;
  invoice: { id: string; invoiceNumber: string } | null;
}

export default function BuyerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorCode, setErrorCode] = useState<403 | 404 | 500 | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setErrorCode(null);
    try {
      const res = await fetch(`/api/orders/${id}`, { cache: "no-store" });
      if (res.status === 401) {
        router.push(`/login?next=/buyer/orders/${id}`);
        return;
      }
      if (res.status === 403) {
        setErrorCode(403);
        return;
      }
      if (res.status === 404) {
        setErrorCode(404);
        return;
      }
      if (!res.ok) {
        setErrorCode(500);
        return;
      }
      const d = await res.json();
      setOrder(d?.order || null);
      if (!d?.order) setErrorCode(404);
    } catch {
      setErrorCode(500);
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  async function handleCancelOrder() {
    setCancelling(true);
    try {
      const preview = await fetch(`/api/orders/${id}/cancellation-preview`).then((r) =>
        r.json()
      );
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
      toast.success(
        "Order Cancelled",
        `Refund estimate: ${formatCurrency(preview.refundAmount)}`
      );
      await loadOrder();
    } finally {
      setCancelling(false);
    }
  }

  const isCancelledOrFailed =
    order?.status === "CANCELLED" || order?.paymentStatus === "FAILED";
  const isFullyPaid =
    !isCancelledOrFailed &&
    (order?.paymentStatus === "PAID" ||
      order?.paymentStatus === "COMPLETED" ||
      (order ? order.amountDue <= 0 && order.amountPaid > 0 : false));
  const isAdvancePaid =
    !isCancelledOrFailed &&
    !isFullyPaid &&
    Boolean(order && order.amountPaid > 0 && order.amountDue > 0);
  const paymentRef =
    order?.payments?.[0]?.razorpayPaymentId || order?.payments?.[0]?.utrNumber || null;

  return (
    <BuyerShell activeKey="orders">
      {loading ? (
        <div className="space-y-4 py-8">
          <div className="skeleton h-32 rounded-[18px]" />
          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <div className="skeleton h-64 rounded-[18px]" />
            <div className="skeleton h-72 rounded-[18px]" />
          </div>
        </div>
      ) : errorCode === 403 ? (
        <EmptyState
          icon={ShieldAlert}
          title="Unauthorized access"
          description="You do not have permission to view this order."
          action={
            <Button asChild variant="primary">
              <Link href="/buyer/orders">Back to My Orders</Link>
            </Button>
          }
        />
      ) : errorCode === 404 || !order ? (
        <EmptyState
          icon={Package}
          title="Order not found"
          description="We could not locate this order reference under your account."
          action={
            <Button asChild variant="primary">
              <Link href="/buyer/orders">View All Orders</Link>
            </Button>
          }
        />
      ) : errorCode === 500 ? (
        <EmptyState
          icon={RotateCcw}
          title="Could not load order"
          description="There was a temporary issue loading this order."
          action={
            <Button variant="primary" onClick={loadOrder}>
              Retry
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          <PageHeader
            title={`Order ${order.orderNumber}`}
            description={`Placed on ${formatDate(order.createdAt)} · ${order.shippingCity}, ${order.shippingState}`}
            actions={
              <div className="flex flex-wrap gap-2">
                {order.invoice && (
                  <Button asChild variant="secondary">
                    <Link href={`/buyer/invoices/${order.invoice.id}`}>
                      <FileText size={15} /> View GST Invoice
                    </Link>
                  </Button>
                )}
                <Button asChild variant="secondary">
                  <Link href={`/buyer/orders/${order.id}/tracking`}>
                    <Truck size={15} /> Track Dispatch
                  </Link>
                </Button>
                {order.status !== "CANCELLED" && order.status !== "DELIVERED" && (
                  <Button
                    variant="danger"
                    onClick={handleCancelOrder}
                    disabled={cancelling}
                  >
                    {cancelling ? "Checking Carrier..." : "Cancel Order"}
                  </Button>
                )}
              </div>
            }
          />

          {/* Status-Accurate Confirmation Banner */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_EXPO }}
            role="status"
            aria-live="polite"
            className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 md:p-8"
          >
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="flex items-start gap-4">
                {isCancelledOrFailed ? (
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[var(--sig-danger-bg)] text-[var(--sig-danger-fg)]">
                    <AlertTriangle size={26} />
                  </div>
                ) : isFullyPaid || isAdvancePaid ? (
                  <CheckmarkDraw className="shrink-0" />
                ) : (
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[var(--sig-warn-bg)] text-[var(--sig-warn-fg)]">
                    <Clock size={26} />
                  </div>
                )}

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge domain="order" status={order.status} />
                    <StatusBadge domain="payment" status={order.paymentStatus} />
                  </div>

                  <h2 className="mt-2.5 text-xl font-semibold text-[var(--ink)] md:text-2xl">
                    {isCancelledOrFailed
                      ? order.status === "CANCELLED"
                        ? "Order cancelled"
                        : "Payment failed or unconfirmed"
                      : isFullyPaid
                        ? "Order placed & payment confirmed"
                        : isAdvancePaid
                          ? "Order confirmed · Advance paid"
                          : order.paymentMode === "UPI_MANUAL"
                            ? "Order created · Pending UPI verification"
                            : "Order created · Payment pending"}
                  </h2>

                  <p className="mt-1.5 max-w-2xl text-14 text-[var(--muted)]">
                    {isCancelledOrFailed
                      ? "This order is not active for dispatch. Contact support if you need assistance or retry payment if eligible."
                      : isFullyPaid
                        ? `Payment of ${formatCurrency(order.amountPaid)} is confirmed.${paymentRef ? ` Reference: ${paymentRef}.` : ""} Your supplier sub-orders are queued for dispatch.`
                        : isAdvancePaid
                          ? `Advance of ${formatCurrency(order.amountPaid)} received. Remaining balance due: ${formatCurrency(order.amountDue)}.`
                          : order.paymentMode === "UPI_MANUAL"
                            ? `Submit your 12-digit UTR reference on the UPI payment page so our accounts desk can verify ${formatCurrency(order.amountDue > 0 ? order.amountDue : order.grandTotal)}.`
                            : `Complete payment of ${formatCurrency(order.amountDue > 0 ? order.amountDue : order.grandTotal)} to begin warehouse dispatch.`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {!isCancelledOrFailed && !isFullyPaid && order.paymentMode === "UPI_MANUAL" && (
                  <Button asChild variant="primary">
                    <Link href={`/buyer/orders/${order.id}/pay-upi`}>
                      <QrCode size={15} /> Submit / View UPI Payment
                    </Link>
                  </Button>
                )}
                <Button asChild variant="secondary">
                  <Link href="/products">
                    Continue Shopping <ArrowRight size={14} />
                  </Link>
                </Button>
              </div>
            </div>
          </motion.div>

          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <div className="space-y-6">
              <RevealSection>
                <Card className="bg-[var(--surface)] p-5">
                  <h3 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                    Order Line Items ({order.items.length})
                  </h3>
                  <div className="mt-4 divide-y divide-[var(--border-soft)] text-14">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-4 py-3.5">
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--ink)]">{item.productName}</div>
                          <div className="mt-0.5 font-mono text-12 text-[var(--muted)]">
                            {item.packLabel} · HSN {item.hsnCode} · {item.packsQty} boxes ×{" "}
                            {formatCurrency(item.buyerUnitPrice)}
                          </div>
                        </div>
                        <span className="tnum shrink-0 font-mono font-semibold text-[var(--ink)]">
                          {formatCurrency(item.lineTotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                </Card>
              </RevealSection>

              <RevealSection delay={0.05}>
                <Card className="bg-[var(--surface)] p-5">
                  <h3 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                    Supplier Dispatches
                  </h3>
                  <div className="mt-3 space-y-2.5">
                    {order.subOrders.map((sub) => (
                      <div
                        key={sub.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)] p-3.5 text-12"
                      >
                        <div>
                          <span className="font-mono font-semibold text-[var(--ink)]">
                            {sub.subOrderNumber}
                          </span>
                          {sub.supplier?.firmName && (
                            <span className="ml-2 text-[var(--muted)]">
                              · {sub.supplier.firmName}
                            </span>
                          )}
                          {sub.waybill && (
                            <span className="ml-2 font-mono text-[var(--accent)]">
                              AWB: {sub.waybill}
                            </span>
                          )}
                        </div>
                        <StatusBadge domain="fulfillment" status={sub.status} />
                      </div>
                    ))}
                  </div>
                </Card>
              </RevealSection>

              <RevealSection delay={0.1}>
                <Card className="bg-[var(--surface)] p-5">
                  <h3 className="flex items-center gap-2 text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                    <MapPin size={15} className="text-[var(--accent)]" /> Delivery Address
                  </h3>
                  <p className="mt-2 text-14 text-[var(--muted)]">
                    <strong className="text-[var(--ink)]">{order.shippingName}</strong>
                    <br />
                    {order.shippingAddress}, {order.shippingCity}, {order.shippingState} –{" "}
                    {order.shippingPincode}
                  </p>
                </Card>
              </RevealSection>
            </div>

            <div className="space-y-4">
              <Card className="h-fit space-y-3 bg-[var(--surface)] p-5 text-14">
                <h3 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                  Payment &amp; GST Summary
                </h3>
                <div className="flex justify-between text-[var(--muted)]">
                  <span>Subtotal</span>
                  <span className="tnum font-mono text-[var(--ink)]">
                    {formatCurrency(order.subtotal)}
                  </span>
                </div>
                {order.cgstAmount + order.sgstAmount > 0 ? (
                  <>
                    <div className="flex justify-between text-12 text-[var(--muted)]">
                      <span>CGST</span>
                      <span className="tnum font-mono">{formatCurrency(order.cgstAmount)}</span>
                    </div>
                    <div className="flex justify-between text-12 text-[var(--muted)]">
                      <span>SGST</span>
                      <span className="tnum font-mono">{formatCurrency(order.sgstAmount)}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between text-12 text-[var(--muted)]">
                    <span>IGST</span>
                    <span className="tnum font-mono">{formatCurrency(order.igstAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[var(--muted)]">
                  <span>Shipping</span>
                  <span className="tnum font-mono text-[var(--ink)]">
                    {formatCurrency(order.shippingCost)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[var(--border)] pt-3 text-base font-semibold text-[var(--ink)]">
                  <span>Grand Total</span>
                  <span className="tnum font-mono">{formatCurrency(order.grandTotal)}</span>
                </div>
                <div className="flex justify-between text-13 font-medium text-[var(--sig-ok-fg)]">
                  <span>Paid</span>
                  <span className="tnum font-mono">{formatCurrency(order.amountPaid)}</span>
                </div>
                <div className="flex justify-between text-13 font-medium text-[var(--sig-warn-fg)]">
                  <span>Balance Due</span>
                  <span className="tnum font-mono">{formatCurrency(order.amountDue)}</span>
                </div>
              </Card>

              <Button asChild variant="ghost" block>
                <Link href={`/contact?subject=order&order=${encodeURIComponent(order.orderNumber)}`}>
                  <LifeBuoy size={15} /> Contact Support
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </BuyerShell>
  );
}
