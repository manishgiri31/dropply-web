"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Info,
  LifeBuoy,
  RotateCcw,
  Truck,
  IndianRupee,
} from "lucide-react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { RevealSection } from "@/components/motion/creative-effects";
import { EASE_EXPO } from "@/lib/motion";
import { formatCurrency, formatDate } from "@/lib/utils";

interface SubOrderRow {
  id: string;
  subOrderNumber: string;
  status: string;
  supplierPayable: number;
  createdAt: string;
  order: {
    orderNumber: string;
    shippingCity: string;
    shippingState: string;
  };
  items: Array<{
    productName: string;
    packLabel: string;
    packsQty: number;
  }>;
}

export default function SupplierReturnsPage() {
  const router = useRouter();
  const [subOrders, setSubOrders] = useState<SubOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await fetch("/api/supplier/sub-orders", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login?next=/supplier/returns");
        return;
      }
      if (!res.ok) {
        setLoadError(true);
        return;
      }
      const d = await res.json();
      setSubOrders(d.subOrders || []);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const cancelledSubOrders = useMemo(
    () => subOrders.filter((s) => s.status === "CANCELLED"),
    [subOrders]
  );

  return (
    <SupplierShell activeKey="returns">
      <PageHeader
        title="Returns, Cancellations & Disputes"
        description="Review cancelled factory sub-orders and understand how cancellations and disputes are handled."
      />

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-28 rounded-[18px]" />
          <Skeleton className="h-48 rounded-[18px]" />
        </div>
      ) : loadError ? (
        <EmptyState
          icon={RotateCcw}
          title="Could not load sub-order records"
          description="There was a temporary issue loading your supplier sub-order data."
          action={
            <Button variant="primary" onClick={loadData}>
              Retry
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Honest Platform Workflow Notice */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: EASE_EXPO }}
            className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-6"
          >
            <div className="flex items-start gap-3.5">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                <Info size={18} />
              </div>
              <div className="space-y-2">
                <h2 className="text-base font-semibold text-[var(--ink)]">
                  How Cancellations &amp; Disputes Are Handled
                </h2>
                <p className="text-13 leading-relaxed text-[var(--muted)]">
                  Order cancellations and refund reconciliations are processed centrally by the Dropply Admin &amp; Accounts desk. Self-serve supplier return-approval or dispute-claim workflows are not currently enabled in the backend.
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button asChild size="sm" variant="secondary">
                    <Link href="/supplier/orders">
                      <Truck size={14} /> View Dispatch Sub-Orders
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="secondary">
                    <Link href="/supplier/payments">
                      <IndianRupee size={14} /> Check Ledger Adjustments
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="primary">
                    <Link href="/supplier/support">
                      <LifeBuoy size={14} /> Contact Trade Desk
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Real Cancelled Sub-Orders from GET /api/supplier/sub-orders */}
          <RevealSection>
            <Card className="bg-[var(--surface)] p-5">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                  Cancelled Sub-Orders ({cancelledSubOrders.length})
                </h2>
                <Link
                  href="/supplier/orders"
                  className="text-12 font-semibold text-[var(--accent)] hover:underline"
                >
                  All Sub-Orders &rsaquo;
                </Link>
              </div>

              {cancelledSubOrders.length === 0 ? (
                <p className="py-8 text-center text-13 text-[var(--muted)]">
                  No cancelled sub-orders recorded for your account.
                </p>
              ) : (
                <div className="mt-3 divide-y divide-[var(--border-soft)]">
                  {cancelledSubOrders.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-13"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-[var(--ink)]">
                            {sub.subOrderNumber}
                          </span>
                          <StatusBadge domain="fulfillment" status={sub.status} />
                        </div>
                        <p className="mt-1 text-12 text-[var(--muted)]">
                          Parent Order {sub.order.orderNumber} · {sub.order.shippingCity},{" "}
                          {sub.order.shippingState} · {formatDate(sub.createdAt)}
                        </p>
                      </div>
                      <div className="tnum font-mono font-semibold text-[var(--ink)]">
                        {formatCurrency(sub.supplierPayable)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </RevealSection>
        </div>
      )}
    </SupplierShell>
  );
}
