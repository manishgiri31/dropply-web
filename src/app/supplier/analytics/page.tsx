"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  BarChart3,
  Boxes,
  CheckCircle2,
  IndianRupee,
  Package,
  RotateCcw,
  Truck,
} from "lucide-react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { RevealSection } from "@/components/motion/creative-effects";
import { EASE_EXPO, SPRING_SNAPPY } from "@/lib/motion";
import { formatCurrency } from "@/lib/utils";

type TimeRange = "7d" | "30d" | "90d" | "all";

interface SubOrderRecord {
  id: string;
  subOrderNumber: string;
  status: string;
  supplierPayable: number;
  createdAt: string;
  items: Array<{
    productName: string;
    packLabel: string;
    packsQty: number;
  }>;
}

interface PaymentRecord {
  id: string;
  amount: number;
  createdAt: string;
}

interface ProductRecord {
  id: string;
  name: string;
  isActive: boolean;
}

const RANGES: Array<{ key: TimeRange; label: string; days: number | null }> = [
  { key: "7d", label: "Last 7 Days", days: 7 },
  { key: "30d", label: "Last 30 Days", days: 30 },
  { key: "90d", label: "Last 90 Days", days: 90 },
  { key: "all", label: "All Time", days: null },
];

export default function SupplierAnalyticsPage() {
  const router = useRouter();
  const [range, setRange] = useState<TimeRange>("30d");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [subOrders, setSubOrders] = useState<SubOrderRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [currentBalance, setCurrentBalance] = useState(0);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const [subRes, invRes, prodRes] = await Promise.all([
        fetch("/api/supplier/sub-orders", { cache: "no-store" }),
        fetch("/api/supplier/invoices", { cache: "no-store" }),
        fetch("/api/supplier/products", { cache: "no-store" }),
      ]);

      if (subRes.status === 401 || invRes.status === 401 || prodRes.status === 401) {
        router.push("/login?next=/supplier/analytics");
        return;
      }
      if (!subRes.ok && !invRes.ok) {
        setLoadError(true);
        return;
      }

      const [subData, invData, prodData] = await Promise.all([
        subRes.ok ? subRes.json() : { subOrders: [] },
        invRes.ok ? invRes.json() : { currentBalance: 0, payments: [] },
        prodRes.ok ? prodRes.json() : { products: [] },
      ]);

      setSubOrders(subData.subOrders || []);
      setPayments(invData.payments || []);
      setCurrentBalance(invData.currentBalance ?? 0);
      setProducts(prodData.products || []);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const cutoffMs = useMemo(() => {
    const selected = RANGES.find((r) => r.key === range);
    if (!selected?.days) return null;
    return Date.now() - selected.days * 24 * 60 * 60 * 1000;
  }, [range]);

  const filteredSubOrders = useMemo(() => {
    if (!cutoffMs) return subOrders;
    return subOrders.filter((s) => new Date(s.createdAt).getTime() >= cutoffMs);
  }, [subOrders, cutoffMs]);

  const filteredPayments = useMemo(() => {
    if (!cutoffMs) return payments;
    return payments.filter((p) => new Date(p.createdAt).getTime() >= cutoffMs);
  }, [payments, cutoffMs]);

  const metrics = useMemo(() => {
    const totalOrders = filteredSubOrders.length;
    const deliveredOrders = filteredSubOrders.filter((s) => s.status === "DELIVERED").length;
    const awaitingDispatch = filteredSubOrders.filter((s) =>
      ["PENDING_PACKING", "READY_TO_DISPATCH"].includes(s.status)
    ).length;
    const totalCartons = filteredSubOrders.reduce(
      (sum, s) => sum + s.items.reduce((acc, it) => acc + it.packsQty, 0),
      0
    );
    const totalPayable = filteredSubOrders.reduce(
      (sum, s) => sum + (s.supplierPayable || 0),
      0
    );
    const settledPayouts = filteredPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const activeProducts = products.filter((p) => p.isActive).length;

    return {
      totalOrders,
      deliveredOrders,
      awaitingDispatch,
      totalCartons,
      totalPayable,
      settledPayouts,
      activeProducts,
    };
  }, [filteredSubOrders, filteredPayments, products]);

  const statusBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of filteredSubOrders) {
      map.set(s.status, (map.get(s.status) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([status, count]) => ({
      status,
      count,
      pct:
        filteredSubOrders.length > 0
          ? Math.round((count / filteredSubOrders.length) * 100)
          : 0,
    }));
  }, [filteredSubOrders]);

  const productPerformance = useMemo(() => {
    const map = new Map<string, { name: string; boxes: number; orders: number }>();
    for (const s of filteredSubOrders) {
      const seenInOrder = new Set<string>();
      for (const it of s.items) {
        const cur = map.get(it.productName) ?? {
          name: it.productName,
          boxes: 0,
          orders: 0,
        };
        cur.boxes += it.packsQty;
        if (!seenInOrder.has(it.productName)) {
          cur.orders += 1;
          seenInOrder.add(it.productName);
        }
        map.set(it.productName, cur);
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.boxes - a.boxes)
      .slice(0, 8);
  }, [filteredSubOrders]);

  const timelineSeries = useMemo(() => {
    const map = new Map<string, { label: string; orders: number; payable: number }>();
    const ordered = [...filteredSubOrders].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
    for (const s of ordered) {
      const d = new Date(s.createdAt);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
      const cur = map.get(key) ?? { label, orders: 0, payable: 0 };
      cur.orders += 1;
      cur.payable += s.supplierPayable || 0;
      map.set(key, cur);
    }
    return Array.from(map.values());
  }, [filteredSubOrders]);

  const maxDailyPayable = useMemo(
    () => Math.max(1, ...timelineSeries.map((t) => t.payable)),
    [timelineSeries]
  );

  return (
    <SupplierShell activeKey="analytics">
      <PageHeader
        title="Supplier Analytics & Business Insights"
        description="Real-time order volume, carton sales, fulfilment breakdown, and payable summaries."
      />

      {/* Time Range Filter */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {RANGES.map((r) => {
          const active = range === r.key;
          return (
            <button
              key={r.key}
              type="button"
              onClick={() => setRange(r.key)}
              className={`relative rounded-pill border px-4 py-1.5 text-12 font-semibold transition-colors ${
                active
                  ? "border-[var(--accent)] text-white"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted-80)]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="sup-analytics-range"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-pill bg-[var(--accent)]"
                />
              )}
              <span className="relative z-10">{r.label}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-28 rounded-[18px]" />
            ))}
          </div>
          <Skeleton className="h-72 rounded-[18px]" />
        </div>
      ) : loadError ? (
        <EmptyState
          icon={RotateCcw}
          title="Could not load analytics"
          description="There was a temporary issue loading your supplier records."
          action={
            <Button variant="primary" onClick={loadAnalytics}>
              Retry
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Summary KPIs */}
          <RevealSection>
            <StatGrid>
              <StatCard label="Sub-Orders (Period)" value={metrics.totalOrders} icon={Truck} />
              <StatCard
                label="Delivered Sub-Orders"
                value={metrics.deliveredOrders}
                icon={CheckCircle2}
              />
              <StatCard
                label="Cartons / Boxes Sold"
                value={metrics.totalCartons}
                icon={Boxes}
              />
              <StatCard
                label="Sub-Order Payable (Period)"
                value={formatCurrency(metrics.totalPayable)}
                icon={IndianRupee}
              />
            </StatGrid>
          </RevealSection>

          {/* Financial Clarity Strip */}
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="bg-[var(--surface)] p-4">
              <div className="text-11 font-medium text-[var(--muted)]">
                Current Ledger Balance
              </div>
              <div className="tnum mt-1 font-mono text-xl font-semibold text-[var(--ink)]">
                {formatCurrency(currentBalance)}
              </div>
            </Card>
            <Card className="bg-[var(--surface)] p-4">
              <div className="text-11 font-medium text-[var(--muted)]">
                Settled Bank Payouts (Period)
              </div>
              <div className="tnum mt-1 font-mono text-xl font-semibold text-[var(--sig-ok-fg)]">
                {formatCurrency(metrics.settledPayouts)}
              </div>
            </Card>
            <Card className="bg-[var(--surface)] p-4">
              <div className="text-11 font-medium text-[var(--muted)]">
                Active Listed SKUs
              </div>
              <div className="tnum mt-1 font-mono text-xl font-semibold text-[var(--ink)]">
                {metrics.activeProducts} / {products.length}
              </div>
            </Card>
          </div>

          {/* Payable Over Time Chart (Only when real records exist) */}
          <RevealSection>
            <Card className="bg-[var(--surface)] p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="flex items-center gap-2 text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                    <BarChart3 size={16} className="text-[var(--accent)]" />
                    Supplier Payable by Dispatch Date
                  </h2>
                  <p className="mt-0.5 text-12 text-[var(--muted)]">
                    Based strictly on recorded sub-orders in the selected period.
                  </p>
                </div>
              </div>

              {timelineSeries.length === 0 ? (
                <p className="py-10 text-center text-13 text-[var(--muted)]">
                  No sub-orders recorded in this time window.
                </p>
              ) : (
                <div className="flex items-end gap-3 overflow-x-auto pb-2 pt-4">
                  {timelineSeries.map((pt, idx) => {
                    const heightPct = Math.max(
                      12,
                      Math.round((pt.payable / maxDailyPayable) * 100)
                    );
                    return (
                      <div
                        key={pt.label + idx}
                        className="flex min-w-[64px] flex-1 flex-col items-center gap-2"
                      >
                        <div className="text-11 font-mono text-[var(--muted)]">
                          {formatCurrency(pt.payable)}
                        </div>
                        <div className="flex h-36 w-full items-end justify-center rounded-[10px] bg-[var(--surface-alt)] p-1.5">
                          <motion.div
                            initial={{ scaleY: 0 }}
                            animate={{ scaleY: 1 }}
                            transition={{
                              duration: 0.4,
                              delay: Math.min(idx * 0.04, 0.25),
                              ease: EASE_EXPO,
                            }}
                            style={{ height: `${heightPct}%`, transformOrigin: "bottom" }}
                            className="w-full max-w-[36px] rounded-[6px] bg-[var(--accent)]"
                          />
                        </div>
                        <div className="text-11 font-medium text-[var(--ink)]">{pt.label}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </RevealSection>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Fulfilment Breakdown */}
            <RevealSection>
              <Card className="h-full bg-[var(--surface)] p-5">
                <h2 className="border-b border-[var(--border)] pb-3 text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                  Fulfilment Status Breakdown
                </h2>
                <div className="mt-4 space-y-3">
                  {statusBreakdown.map((row) => (
                    <div key={row.status} className="space-y-1.5 text-13">
                      <div className="flex items-center justify-between">
                        <StatusBadge domain="fulfillment" status={row.status} />
                        <span className="tnum font-mono text-12 font-semibold text-[var(--ink)]">
                          {row.count} ({row.pct}%)
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-alt)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent)]"
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                  {statusBreakdown.length === 0 && (
                    <p className="py-6 text-center text-13 text-[var(--muted)]">
                      No fulfilment data for this period.
                    </p>
                  )}
                </div>
              </Card>
            </RevealSection>

            {/* Product Performance */}
            <RevealSection delay={0.05}>
              <Card className="h-full bg-[var(--surface)] p-5">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                    Top Products by Cartons Sold
                  </h2>
                  <Link
                    href="/supplier/products"
                    className="text-12 font-semibold text-[var(--accent)] hover:underline"
                  >
                    Manage Catalog &rsaquo;
                  </Link>
                </div>
                <div className="mt-3 divide-y divide-[var(--border-soft)]">
                  {productPerformance.map((p) => (
                    <div
                      key={p.name}
                      className="flex items-center justify-between gap-3 py-3 text-13"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Package size={15} className="shrink-0 text-[var(--accent)]" />
                        <span className="truncate font-medium text-[var(--ink)]">{p.name}</span>
                      </div>
                      <div className="tnum shrink-0 font-mono text-12 text-[var(--muted)]">
                        <strong className="text-[var(--ink)]">{p.boxes}</strong> boxes · {p.orders} order(s)
                      </div>
                    </div>
                  ))}
                  {productPerformance.length === 0 && (
                    <p className="py-6 text-center text-13 text-[var(--muted)]">
                      No product sales recorded in this period.
                    </p>
                  )}
                </div>
              </Card>
            </RevealSection>
          </div>
        </div>
      )}
    </SupplierShell>
  );
}
