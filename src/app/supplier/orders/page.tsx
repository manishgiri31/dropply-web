"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Package,
  RefreshCw,
  RotateCcw,
  Truck,
} from "lucide-react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { EASE_EXPO, SPRING_SNAPPY } from "@/lib/motion";
import { formatCurrency, formatDate } from "@/lib/utils";

interface SubOrderItem {
  id: string;
  subOrderNumber: string;
  status: string;
  supplierPayable: number;
  waybill: string | null;
  courierName: string | null;
  trackingUrl: string | null;
  dispatchedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  warehouse?: { city: string; pincode: string };
  order: {
    orderNumber: string;
    shippingCity: string;
    shippingState: string;
    shippingPincode: string;
    paymentMode: string;
    paymentStatus: string;
    createdAt: string;
  };
  items: Array<{
    id?: string;
    productName: string;
    packLabel: string;
    packsQty: number;
    hsnCode?: string;
  }>;
}

const STATUS_FILTERS = [
  { key: "ALL", label: "All" },
  { key: "PENDING_PACKING", label: "Pending Packing" },
  { key: "READY_TO_DISPATCH", label: "Ready to Dispatch" },
  { key: "DISPATCHED", label: "Dispatched" },
  { key: "DELIVERED", label: "Delivered" },
  { key: "CANCELLED", label: "Cancelled" },
] as const;

export default function SupplierOrdersPage() {
  const router = useRouter();
  const [subOrders, setSubOrders] = useState<SubOrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<"action_first" | "newest" | "oldest">("action_first");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedWaybill, setCopiedWaybill] = useState<string | null>(null);

  const [confirmTarget, setConfirmTarget] = useState<SubOrderItem | null>(null);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);

  const loadSubOrders = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await fetch("/api/supplier/sub-orders", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login?next=/supplier/orders");
        return;
      }
      if (!res.ok) {
        setLoadError(true);
        return;
      }
      const data = await res.json();
      setSubOrders(data.subOrders || []);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadSubOrders();
  }, [loadSubOrders]);

  const counts = useMemo(() => {
    const total = subOrders.length;
    const needsAction = subOrders.filter((s) =>
      ["PENDING_PACKING", "READY_TO_DISPATCH"].includes(s.status)
    ).length;
    const dispatched = subOrders.filter((s) => s.status === "DISPATCHED").length;
    const delivered = subOrders.filter((s) => s.status === "DELIVERED").length;
    return { total, needsAction, dispatched, delivered };
  }, [subOrders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = subOrders.filter((s) => {
      if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
      if (!q) return true;
      const matchSub = s.subOrderNumber.toLowerCase().includes(q);
      const matchParent = s.order.orderNumber.toLowerCase().includes(q);
      const matchAwb = (s.waybill || "").toLowerCase().includes(q);
      const matchItem = s.items.some((it) => it.productName.toLowerCase().includes(q));
      return matchSub || matchParent || matchAwb || matchItem;
    });

    if (sortBy === "oldest") {
      return [...list].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    }
    if (sortBy === "action_first") {
      const weight = (st: string) =>
        st === "PENDING_PACKING" || st === "READY_TO_DISPATCH" ? 0 : 1;
      return [...list].sort((a, b) => weight(a.status) - weight(b.status));
    }
    return list;
  }, [subOrders, query, statusFilter, sortBy]);

  async function handleDispatch(subOrderId: string) {
    setDispatchingId(subOrderId);
    try {
      const res = await fetch(`/api/supplier/sub-orders/${subOrderId}/dispatch`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Dispatch failed", data.error || "Check pickup warehouse and order status.");
        return;
      }
      const awb = data?.subOrder?.waybill || data?.waybill || "Assigned";
      toast.success("Manifested with Shiprocket", `AWB: ${awb}`);
      setConfirmTarget(null);
      await loadSubOrders();
    } catch {
      toast.error("Network error", "Could not manifest sub-order.");
    } finally {
      setDispatchingId(null);
    }
  }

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
    <SupplierShell activeKey="orders">
      <PageHeader
        title="Dispatch Queue (Sub-Orders)"
        description="Pack confirmed buyer orders and generate Shiprocket AWBs directly from your factory gate."
        actions={
          <Button type="button" variant="secondary" size="sm" onClick={loadSubOrders}>
            <RefreshCw size={14} /> Refresh Queue
          </Button>
        }
      />

      {!loading && !loadError && (
        <div className="mb-6 space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Total Sub-Orders", val: counts.total },
              { label: "Needs Dispatch", val: counts.needsAction },
              { label: "Dispatched", val: counts.dispatched },
              { label: "Delivered", val: counts.delivered },
            ].map((c) => (
              <div
                key={c.label}
                className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
              >
                <div className="text-11 font-medium text-[var(--muted)]">{c.label}</div>
                <div className="tnum mt-1 text-xl font-semibold text-[var(--ink)]">{c.val}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-[220px] flex-1">
              <SearchInput
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search sub-order, parent order, AWB, or product..."
              />
            </div>
            <div className="w-48 shrink-0">
              <Select
                aria-label="Sort sub-orders"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "action_first" | "newest" | "oldest")
                }
              >
                <option value="action_first">Action Required First</option>
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {STATUS_FILTERS.map((f) => {
              const active = statusFilter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStatusFilter(f.key)}
                  className={`relative shrink-0 rounded-pill border px-3.5 py-1.5 text-12 font-semibold transition-colors ${
                    active
                      ? "border-[var(--accent)] text-white"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted-80)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sup-orders-status-pill"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-pill bg-[var(--accent)]"
                    />
                  )}
                  <span className="relative z-10">{f.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 rounded-[18px]" />
          ))}
        </div>
      ) : loadError ? (
        <EmptyState
          icon={RotateCcw}
          title="Could not load dispatch queue"
          description="There was a temporary issue loading your supplier sub-orders."
          action={
            <Button variant="primary" onClick={loadSubOrders}>
              Retry
            </Button>
          }
        />
      ) : subOrders.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No buyer sub-orders yet"
          description="When buyers order your carton SKUs, their warehouse dispatches appear here."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No matching sub-orders"
          description="No dispatches match your current search or status filter."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQuery("");
                setStatusFilter("ALL");
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((sub, idx) => {
            const expanded = expandedId === sub.id;
            const canDispatch =
              !sub.waybill &&
              ["PENDING_PACKING", "READY_TO_DISPATCH"].includes(sub.status);
            const totalBoxes = sub.items.reduce((s, it) => s + it.packsQty, 0);

            return (
              <motion.div
                key={sub.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.3,
                  delay: Math.min(idx * 0.04, 0.25),
                  ease: EASE_EXPO,
                }}
              >
                <Card className="bg-[var(--surface)] p-5">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-base font-semibold text-[var(--ink)]">
                          {sub.subOrderNumber}
                        </span>
                        <StatusBadge domain="fulfillment" status={sub.status} />
                        <StatusBadge domain="payment" status={sub.order.paymentStatus} />
                      </div>
                      <p className="mt-1.5 text-12 text-[var(--muted)]">
                        Parent Order{" "}
                        <strong className="font-mono text-[var(--ink)]">
                          {sub.order.orderNumber}
                        </strong>{" "}
                        · {sub.order.shippingCity}, {sub.order.shippingState} ({sub.order.shippingPincode})
                        · {totalBoxes} box(es) · {formatDate(sub.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="mr-2 text-left lg:text-right">
                        <div className="text-11 text-[var(--muted)]">Supplier Payable</div>
                        <div className="tnum font-mono text-base font-semibold text-[var(--ink)]">
                          {formatCurrency(sub.supplierPayable)}
                        </div>
                      </div>

                      {sub.waybill ? (
                        <button
                          type="button"
                          onClick={() => copyAwb(sub.waybill!)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-1.5 font-mono text-12 font-semibold text-[var(--ink)] hover:border-[var(--accent)]"
                        >
                          <span>AWB: {sub.waybill}</span>
                          {copiedWaybill === sub.waybill ? (
                            <Check size={12} className="text-[var(--sig-ok-fg)]" />
                          ) : (
                            <Copy size={12} />
                          )}
                        </button>
                      ) : canDispatch ? (
                        <Button
                          size="sm"
                          variant="primary"
                          loading={dispatchingId === sub.id}
                          onClick={() => setConfirmTarget(sub)}
                        >
                          <Truck size={14} /> Dispatch via Shiprocket
                        </Button>
                      ) : (
                        <span className="text-12 text-[var(--muted)]">
                          {sub.status === "CANCELLED" ? "Cancelled" : "Awaiting status"}
                        </span>
                      )}

                      {sub.trackingUrl && (
                        <Button asChild size="sm" variant="secondary">
                          <a href={sub.trackingUrl} target="_blank" rel="noopener noreferrer">
                            Track <ExternalLink size={12} />
                          </a>
                        </Button>
                      )}

                      <button
                        type="button"
                        aria-expanded={expanded}
                        aria-label="Toggle sub-order details"
                        onClick={() => setExpandedId(expanded ? null : sub.id)}
                        className="grid h-8 w-8 place-items-center rounded-full border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-alt)]"
                      >
                        <ChevronDown
                          size={15}
                          className={`transition-transform ${expanded ? "rotate-180" : ""}`}
                        />
                      </button>
                    </div>
                  </div>

                  <AnimatePresence>
                    {expanded && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={SPRING_SNAPPY}
                        className="mt-4 grid gap-4 border-t border-[var(--border-soft)] pt-4 md:grid-cols-2"
                      >
                        <div>
                          <div className="text-11 font-semibold uppercase tracking-wider text-[var(--muted)]">
                            Carton Line Items
                          </div>
                          <ul className="mt-2 space-y-1.5 text-13">
                            {sub.items.map((it, i) => (
                              <li key={it.id || i} className="flex justify-between gap-2">
                                <span className="text-[var(--ink)]">
                                  {it.productName} ({it.packLabel})
                                </span>
                                <span className="tnum shrink-0 font-mono text-[var(--muted)]">
                                  × {it.packsQty} boxes
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="rounded-[12px] bg-[var(--surface-alt)] p-3.5 text-12 text-[var(--muted)]">
                          <div className="font-semibold text-[var(--ink)]">Logistics Metadata</div>
                          <div className="mt-1 space-y-1">
                            {sub.warehouse && (
                              <div>
                                Pickup Hub: {sub.warehouse.city} ({sub.warehouse.pincode})
                              </div>
                            )}
                            {sub.courierName && <div>Courier: {sub.courierName}</div>}
                            {sub.dispatchedAt && (
                              <div>Dispatched: {formatDate(sub.dispatchedAt)}</div>
                            )}
                            {sub.deliveredAt && (
                              <div>Delivered: {formatDate(sub.deliveredAt)}</div>
                            )}
                            <div>Buyer Payment Mode: {sub.order.paymentMode}</div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Confirmation Dialog before Shiprocket Manifest */}
      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onOpenChange={(open) => {
          if (!open) setConfirmTarget(null);
        }}
        title="Confirm Shiprocket Dispatch"
        description={
          confirmTarget
            ? `Generate Shiprocket shipment and AWB for ${confirmTarget.subOrderNumber} (${confirmTarget.order.shippingCity})?`
            : ""
        }
        confirmLabel="Manifest & Generate AWB"
        loading={Boolean(dispatchingId)}
        onConfirm={() => {
          if (confirmTarget) return handleDispatch(confirmTarget.id);
        }}
      />
    </SupplierShell>
  );
}
