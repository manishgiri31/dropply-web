"use client";

import { useCallback, useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  MapPin,
  Package,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { BuyerShell } from "@/components/buyer/buyer-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "@/components/ui/toast";
import { EASE_EXPO } from "@/lib/motion";
import { formatDate } from "@/lib/utils";

interface TrackingEventItem {
  status: string;
  location: string;
  activity: string;
  timestamp: string;
}

interface TrackingSubOrder {
  id: string;
  subOrderNumber: string;
  status: string;
  waybill: string | null;
  courierName: string | null;
  trackingUrl: string | null;
  dispatchedAt: string | null;
  deliveredAt: string | null;
  supplier: { firmName: string; supplierCode?: string };
  warehouse: { city: string; pincode: string };
  trackingEvents?: TrackingEventItem[];
  liveTracking: {
    status: string;
    currentLocation: string;
    estimatedDelivery: string | null;
    events: TrackingEventItem[];
  } | null;
}

export default function BuyerOrderTrackingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [orderNumber, setOrderNumber] = useState("");
  const [subOrders, setSubOrders] = useState<TrackingSubOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorCode, setErrorCode] = useState<403 | 404 | 500 | null>(null);
  const [copiedWaybill, setCopiedWaybill] = useState<string | null>(null);

  const loadTracking = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setErrorCode(null);

      try {
        const res = await fetch(`/api/orders/${id}/tracking`, { cache: "no-store" });
        if (res.status === 401) {
          router.push(`/login?next=/buyer/orders/${id}/tracking`);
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
        setOrderNumber(d.orderNumber || "");
        setSubOrders(d.subOrders || []);
        if (isRefresh) {
          toast.success("Tracking refreshed", "Latest courier scan status loaded.");
        }
      } catch {
        setErrorCode(500);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id, router]
  );

  useEffect(() => {
    loadTracking(false);
  }, [loadTracking]);

  async function copyAwb(awb: string) {
    try {
      await navigator.clipboard.writeText(awb);
      setCopiedWaybill(awb);
      toast.success("AWB Copied", `${awb} copied to clipboard.`);
      setTimeout(() => setCopiedWaybill(null), 1500);
    } catch {
      toast.error("Copy failed", "Unable to copy AWB.");
    }
  }

  return (
    <BuyerShell activeKey="orders">
      <div className="mb-4">
        <Link
          href={`/buyer/orders/${id}`}
          className="inline-flex items-center gap-1.5 text-13 font-medium text-[var(--accent)] hover:underline"
        >
          <ArrowLeft size={14} /> Back to Order Details
        </Link>
      </div>

      <PageHeader
        title={`Order Tracking${orderNumber ? ` · ${orderNumber}` : ""}`}
        description="Real-time carton scans grouped by supplier pickup warehouse."
        actions={
          <Button
            type="button"
            variant="secondary"
            loading={refreshing}
            onClick={() => loadTracking(true)}
          >
            <RefreshCw size={14} /> Refresh Tracking
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-44 rounded-[18px]" />
          <Skeleton className="h-44 rounded-[18px]" />
        </div>
      ) : errorCode === 403 ? (
        <EmptyState
          icon={ShieldAlert}
          title="Unauthorized access"
          description="You do not have permission to view tracking for this order."
          action={
            <Button asChild variant="primary">
              <Link href="/buyer/orders">Back to My Orders</Link>
            </Button>
          }
        />
      ) : errorCode === 404 ? (
        <EmptyState
          icon={Package}
          title="Order not found"
          description="We could not locate tracking for this order."
          action={
            <Button asChild variant="primary">
              <Link href="/buyer/orders">View All Orders</Link>
            </Button>
          }
        />
      ) : errorCode === 500 ? (
        <EmptyState
          icon={RotateCcw}
          title="Tracking unavailable"
          description="There was a temporary issue contacting the tracking service."
          action={
            <Button variant="primary" onClick={() => loadTracking(false)}>
              Retry
            </Button>
          }
        />
      ) : subOrders.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No shipments created yet"
          description="This order is awaiting warehouse packing and sub-order dispatch."
          action={
            <Button asChild variant="secondary">
              <Link href={`/buyer/orders/${id}`}>View Order Details</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {subOrders.length > 1 && (
            <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-13 text-[var(--muted)]">
              This order is fulfilled across{" "}
              <strong className="text-[var(--ink)]">{subOrders.length} separate supplier warehouses</strong>.
              Individual cartons may arrive in separate dispatches.
            </div>
          )}

          {subOrders.map((sub, idx) => {
            const events =
              sub.liveTracking?.events?.length
                ? sub.liveTracking.events
                : sub.trackingEvents || [];

            return (
              <motion.div
                key={sub.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.32,
                  delay: Math.min(idx * 0.06, 0.25),
                  ease: EASE_EXPO,
                }}
              >
                <Card className="bg-[var(--surface)] p-6">
                  <div className="flex flex-col justify-between gap-4 border-b border-[var(--border)] pb-4 md:flex-row md:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Truck className="h-4 w-4 text-[var(--accent)]" />
                        <span className="font-mono text-base font-semibold text-[var(--ink)]">
                          {sub.subOrderNumber}
                        </span>
                        <StatusBadge domain="fulfillment" status={sub.status} />
                      </div>
                      <p className="mt-1.5 text-12 text-[var(--muted)]">
                        Origin: <strong className="text-[var(--ink)]">{sub.supplier.firmName}</strong>{" "}
                        ({sub.warehouse.city} - {sub.warehouse.pincode})
                        {sub.courierName ? ` · Courier: ${sub.courierName}` : ""}
                        {sub.dispatchedAt ? ` · Dispatched ${formatDate(sub.dispatchedAt)}` : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {sub.waybill && (
                        <button
                          type="button"
                          onClick={() => copyAwb(sub.waybill!)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-1 font-mono text-12 font-semibold text-[var(--ink)] hover:border-[var(--accent)]"
                        >
                          <span>AWB: {sub.waybill}</span>
                          {copiedWaybill === sub.waybill ? (
                            <Check size={12} className="text-[var(--sig-ok-fg)]" />
                          ) : (
                            <Copy size={12} />
                          )}
                        </button>
                      )}
                      {sub.trackingUrl && (
                        <Button asChild size="sm" variant="secondary">
                          <a href={sub.trackingUrl} target="_blank" rel="noopener noreferrer">
                            Courier Link <ExternalLink size={12} />
                          </a>
                        </Button>
                      )}
                    </div>
                  </div>

                  {(sub.liveTracking?.currentLocation || sub.liveTracking?.estimatedDelivery) && (
                    <div className="mt-4 flex flex-wrap gap-4 rounded-[12px] bg-[var(--surface-alt)] px-4 py-3 text-12">
                      {sub.liveTracking.currentLocation && (
                        <div className="flex items-center gap-1.5 font-medium text-[var(--ink)]">
                          <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" />
                          <span>Current Location: {sub.liveTracking.currentLocation}</span>
                        </div>
                      )}
                      {sub.liveTracking.estimatedDelivery && (
                        <div className="text-[var(--muted)]">
                          Estimated Delivery:{" "}
                          <strong className="text-[var(--ink)]">
                            {formatDate(sub.liveTracking.estimatedDelivery)}
                          </strong>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Vertical Scan Timeline */}
                  <div className="mt-5 space-y-4">
                    {events.length > 0 ? (
                      events.map((ev, evIdx) => (
                        <div key={evIdx} className="relative flex items-start gap-3.5 pl-1 text-13">
                          <div className="relative mt-1.5 flex flex-col items-center">
                            <span
                              className={`h-2.5 w-2.5 rounded-full ${
                                evIdx === 0 ? "bg-[var(--accent)]" : "bg-[var(--border-strong)]"
                              }`}
                            />
                          </div>
                          <div>
                            <div className="font-semibold text-[var(--ink)]">
                              {ev.status}
                              {ev.location ? ` — ${ev.location}` : ""}
                            </div>
                            <div className="mt-0.5 text-12 text-[var(--muted)]">
                              {ev.activity}
                              {ev.timestamp ? ` · ${formatDate(ev.timestamp)}` : ""}
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-13 text-[var(--muted)]">
                        {sub.waybill
                          ? "AWB assigned. Further courier facility scans are pending."
                          : "Pending supplier packing and courier manifest."}
                      </p>
                    )}
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </BuyerShell>
  );
}
