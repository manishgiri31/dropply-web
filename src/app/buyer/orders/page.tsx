"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronDown,
  Copy,
  FileText,
  Package,
  RotateCcw,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { BuyerShell } from "@/components/buyer/buyer-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "@/components/ui/toast";
import { EASE_EXPO, SPRING_SNAPPY } from "@/lib/motion";
import { formatCurrency, formatDate } from "@/lib/utils";

interface OrderListItem {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMode: string;
  grandTotal: number;
  amountPaid: number;
  amountDue: number;
  createdAt: string;
  items: Array<{
    id: string;
    productName: string;
    packLabel: string;
    packsQty: number;
  }>;
  subOrders: Array<{
    id: string;
    subOrderNumber: string;
    status: string;
    waybill: string | null;
    courierName: string | null;
  }>;
  invoice: { id: string; invoiceNumber: string } | null;
}

const STATUS_FILTERS = [
  { key: "ALL", label: "All Orders" },
  { key: "PENDING", label: "Pending" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "PROCESSING", label: "Processing" },
  { key: "DISPATCHED", label: "Dispatched" },
  { key: "DELIVERED", label: "Delivered" },
  { key: "CANCELLED", label: "Cancelled" },
] as const;

export default function BuyerOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<"newest" | "oldest">("newest");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await fetch("/api/orders", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login?next=/buyer/orders");
        return;
      }
      if (!res.ok) {
        setLoadError(true);
        return;
      }
      const d = await res.json();
      setOrders(d.orders || []);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = orders.filter((o) => {
      if (statusFilter !== "ALL" && o.status !== statusFilter) return false;
      if (!q) return true;
      const matchesOrder = o.orderNumber.toLowerCase().includes(q);
      const matchesItem = o.items?.some((it) => it.productName.toLowerCase().includes(q));
      const matchesWaybill = o.subOrders?.some((s) =>
        (s.waybill || "").toLowerCase().includes(q)
      );
      return matchesOrder || matchesItem || matchesWaybill;
    });
    if (sortBy === "oldest") {
      return [...list].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    }
    return list;
  }, [orders, query, statusFilter, sortBy]);

  async function copyOrderNumber(orderNumber: string) {
    try {
      await navigator.clipboard.writeText(orderNumber);
      setCopiedId(orderNumber);
      toast.success("Copied", `${orderNumber} copied to clipboard.`);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      toast.error("Copy failed", "Unable to copy order number.");
    }
  }

  return (
    <BuyerShell activeKey="orders">
      <PageHeader
        title="Orders & Sub-Order Tracking"
        description={`Manage your wholesale orders (${orders.length} total), multi-supplier dispatches, and GST invoices.`}
      />

      {/* Search, Status Filters & Sort */}
      <div className="mb-6 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-[220px] flex-1">
            <SearchInput
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by Order ID, product name, or AWB..."
            />
          </div>
          <div className="w-44 shrink-0">
            <Select
              aria-label="Sort orders"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "newest" | "oldest")}
            >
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
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted-80)] hover:border-[var(--border-strong)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="buyer-orders-status-pill"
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

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 rounded-[18px]" />
          ))}
        </div>
      ) : loadError ? (
        <EmptyState
          icon={RotateCcw}
          title="Could not load orders"
          description="There was a temporary issue loading your wholesale orders."
          action={
            <Button variant="primary" onClick={loadOrders}>
              Retry
            </Button>
          }
        />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No orders yet"
          description="Browse factory-direct hardware, plywood fittings, and sanitaryware to place your first wholesale order."
          action={
            <Button asChild variant="primary">
              <Link href="/products">Browse Catalog</Link>
            </Button>
          }
        />
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No matching orders"
          description="No orders match your current search or status filter."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQuery("");
                setStatusFilter("ALL");
              }}
            >
              Clear Filters
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order, idx) => {
            const expanded = expandedId === order.id;
            const totalUnits = order.items?.reduce((s, it) => s + it.packsQty, 0) ?? 0;

            return (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.3,
                  delay: Math.min(idx * 0.04, 0.25),
                  ease: EASE_EXPO,
                }}
              >
                <Card className="bg-[var(--surface)] p-5 transition-colors hover:border-[var(--border-strong)]">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/buyer/orders/${order.id}`}
                          className="font-mono text-base font-semibold text-[var(--ink)] hover:text-[var(--accent)]"
                        >
                          {order.orderNumber}
                        </Link>
                        <button
                          type="button"
                          onClick={() => copyOrderNumber(order.orderNumber)}
                          aria-label={`Copy ${order.orderNumber}`}
                          className="rounded-full p-1 text-[var(--muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--ink)]"
                        >
                          {copiedId === order.orderNumber ? (
                            <Check size={13} className="text-[var(--sig-ok-fg)]" />
                          ) : (
                            <Copy size={13} />
                          )}
                        </button>
                        <StatusBadge domain="order" status={order.status} />
                        <StatusBadge domain="payment" status={order.paymentStatus} />
                      </div>
                      <p className="mt-1.5 text-12 text-[var(--muted)]">
                        Placed {formatDate(order.createdAt)} · {order.items?.length ?? 0} SKU(s) ({totalUnits} boxes) ·{" "}
                        {order.subOrders.length} factory shipment(s)
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="mr-2 text-left lg:text-right">
                        <div className="tnum font-mono text-base font-semibold text-[var(--ink)]">
                          {formatCurrency(order.grandTotal)}
                        </div>
                        {order.amountDue > 0 && (
                          <div className="tnum text-11 font-medium text-[var(--sig-warn-fg)]">
                            Due: {formatCurrency(order.amountDue)}
                          </div>
                        )}
                      </div>

                      {order.paymentMode === "UPI_MANUAL" && order.paymentStatus !== "PAID" && (
                        <Button asChild size="sm" variant="primary">
                          <Link href={`/buyer/orders/${order.id}/pay-upi`}>Pay UPI</Link>
                        </Button>
                      )}
                      {order.invoice && (
                        <Button asChild size="sm" variant="secondary">
                          <Link href={`/buyer/invoices/${order.invoice.id}`}>
                            <FileText size={13} /> Invoice
                          </Link>
                        </Button>
                      )}
                      <Button asChild size="sm" variant="secondary">
                        <Link href={`/buyer/orders/${order.id}/tracking`}>
                          <Truck size={13} /> Track
                        </Link>
                      </Button>
                      <Button asChild size="sm" variant="secondary">
                        <Link href={`/buyer/orders/${order.id}`}>Details</Link>
                      </Button>
                      <button
                        type="button"
                        aria-expanded={expanded}
                        aria-label="Toggle order items preview"
                        onClick={() => setExpandedId(expanded ? null : order.id)}
                        className="grid h-8 w-8 place-items-center rounded-full border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-alt)]"
                      >
                        <ChevronDown
                          size={15}
                          className={`transition-transform ${expanded ? "rotate-180" : ""}`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Expandable Items & Sub-Orders Preview */}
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
                            Items
                          </div>
                          <ul className="mt-2 space-y-1.5 text-13">
                            {order.items.map((it) => (
                              <li key={it.id} className="flex justify-between gap-2">
                                <span className="truncate text-[var(--ink)]">{it.productName}</span>
                                <span className="tnum shrink-0 text-[var(--muted)]">
                                  {it.packsQty} × {it.packLabel}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <div className="text-11 font-semibold uppercase tracking-wider text-[var(--muted)]">
                            Supplier Shipments
                          </div>
                          <ul className="mt-2 space-y-1.5 text-12">
                            {order.subOrders.map((sub) => (
                              <li
                                key={sub.id}
                                className="flex items-center justify-between rounded-[8px] bg-[var(--surface-alt)] px-3 py-1.5"
                              >
                                <span className="font-mono font-semibold text-[var(--ink)]">
                                  {sub.subOrderNumber}
                                  {sub.waybill ? ` · AWB ${sub.waybill}` : ""}
                                </span>
                                <StatusBadge domain="fulfillment" status={sub.status} />
                              </li>
                            ))}
                          </ul>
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
    </BuyerShell>
  );
}
