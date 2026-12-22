"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ShoppingCart,
  ClipboardList,
  FileText,
  IndianRupee,
  Package,
  UserCircle2,
  LifeBuoy,
  Truck,
  RotateCcw,
} from "lucide-react";
import { BuyerShell } from "@/components/buyer/buyer-shell";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberOdometer, RevealSection } from "@/components/motion/creative-effects";
import { EASE_EXPO } from "@/lib/motion";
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

interface BuyerAccount {
  firmName: string;
  ownerName: string;
  gstNumber: string | null;
  gstVerified: boolean;
  addressLine1: string;
  outstandingDues: number;
  user?: {
    email: string;
    mobile: string;
    emailVerified: string | null;
    mobileVerified: boolean;
  };
}

export default function BuyerDashboardPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [buyer, setBuyer] = useState<BuyerAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const [oRes, bRes] = await Promise.all([
        fetch("/api/orders", { cache: "no-store" }),
        fetch("/api/buyer/account", { cache: "no-store" }),
      ]);
      if (oRes.status === 401 || bRes.status === 401) {
        router.push("/login?next=/buyer/dashboard");
        return;
      }
      if (!oRes.ok && !bRes.ok) {
        setLoadError(true);
        return;
      }
      const [oData, bData] = await Promise.all([
        oRes.ok ? oRes.json() : { orders: [] },
        bRes.ok ? bRes.json() : null,
      ]);
      setOrders(oData.orders || []);
      setBuyer(bData?.buyer || null);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const totalSpend = useMemo(
    () => orders.reduce((s, o) => s + o.grandTotal, 0),
    [orders]
  );
  const pendingDispatches = useMemo(
    () =>
      orders.filter((o) =>
        ["CONFIRMED", "PROCESSING", "PARTIALLY_SHIPPED"].includes(o.status)
      ).length,
    [orders]
  );
  const dues = buyer?.outstandingDues || 0;

  const profileCompletion = useMemo(() => {
    if (!buyer) return 0;
    const checks = [
      Boolean(buyer.ownerName),
      Boolean(buyer.addressLine1 && buyer.addressLine1 !== "To be updated"),
      Boolean(buyer.gstNumber),
      Boolean(buyer.user?.emailVerified),
      Boolean(buyer.user?.mobileVerified),
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [buyer]);

  return (
    <BuyerShell activeKey="dashboard">
      <PageHeader
        title="B2B Trade Overview"
        description="Monitor carton orders, GST tax invoices, Shiprocket AWBs, and trade dues."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="secondary">
              <Link href="/products">Add SKUs</Link>
            </Button>
            <Button asChild variant="primary">
              <Link href="/buyer/checkout">Proceed to Checkout</Link>
            </Button>
          </div>
        }
      />

      {loading ? (
        <div className="space-y-6">
          <Skeleton className="h-32 rounded-[18px]" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-28 rounded-[18px]" />
            ))}
          </div>
          <Skeleton className="h-64 rounded-[18px]" />
        </div>
      ) : loadError ? (
        <EmptyState
          icon={RotateCcw}
          title="Could not load dashboard"
          description="There was a temporary issue loading your buyer account."
          action={
            <Button variant="primary" onClick={loadDashboard}>
              Retry
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Welcome & Profile Completion Banner */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_EXPO }}
            className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-6"
          >
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <p className="font-mono text-11 font-semibold uppercase tracking-wider text-[var(--accent)]">
                  {buyer?.firmName || "B2B Trade Buyer"}
                </p>
                <h2 className="mt-1 text-xl font-semibold text-[var(--ink)]">
                  Welcome back, {buyer?.ownerName || buyer?.firmName || "Partner"}
                </h2>
                <p className="mt-1 text-13 text-[var(--muted)]">
                  Profile completion: <strong className="tnum text-[var(--ink)]">{profileCompletion}%</strong>
                  {buyer?.gstNumber ? ` · GSTIN ${buyer.gstNumber}` : " · Add GSTIN in Profile for ITC billing"}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button asChild size="sm" variant="secondary">
                  <Link href="/products">
                    <Package size={14} /> Browse Catalog
                  </Link>
                </Button>
                <Button asChild size="sm" variant="secondary">
                  <Link href="/buyer/orders">
                    <Truck size={14} /> Orders
                  </Link>
                </Button>
                <Button asChild size="sm" variant="secondary">
                  <Link href="/buyer/profile">
                    <UserCircle2 size={14} /> Profile &amp; Address
                  </Link>
                </Button>
                <Button asChild size="sm" variant="ghost">
                  <Link href="/contact">
                    <LifeBuoy size={14} /> Support
                  </Link>
                </Button>
              </div>
            </div>
          </motion.div>

          {/* Live Stats */}
          <RevealSection>
            <StatGrid>
              <StatCard
                label="Total Orders"
                value={<NumberOdometer value={orders.length} />}
                icon={ClipboardList}
              />
              <StatCard
                label="Total Trade Volume"
                value={formatCurrency(totalSpend)}
                icon={IndianRupee}
              />
              <StatCard
                label="Pending Dispatches"
                value={<NumberOdometer value={pendingDispatches} />}
                icon={ShoppingCart}
              />
              <StatCard
                label="Previous Dues"
                value={formatCurrency(dues)}
                icon={FileText}
              />
            </StatGrid>
          </RevealSection>

          {/* Recent Orders */}
          <RevealSection delay={0.05}>
            <Card className="bg-[var(--surface)] p-5">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                  Recent Wholesale Orders
                </h2>
                <Link
                  href="/buyer/orders"
                  className="text-12 font-semibold text-[var(--accent)] hover:underline"
                >
                  View All Orders &rsaquo;
                </Link>
              </div>
              <div className="mt-3 divide-y divide-[var(--border-soft)]">
                {orders.slice(0, 8).map((o) => (
                  <div
                    key={o.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-14"
                  >
                    <div>
                      <Link
                        href={`/buyer/orders/${o.id}`}
                        className="font-mono font-semibold text-[var(--ink)] hover:text-[var(--accent)] hover:underline"
                      >
                        {o.orderNumber}
                      </Link>
                      <div className="text-12 text-[var(--muted)]">
                        {formatDate(o.createdAt)} · {o.paymentMode}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <StatusBadge domain="order" status={o.status} />
                      <StatusBadge domain="payment" status={o.paymentStatus} />
                      <span className="tnum font-mono font-semibold text-[var(--ink)]">
                        {formatCurrency(o.grandTotal)}
                      </span>
                      <Button asChild size="xs" variant="secondary">
                        <Link href={`/buyer/orders/${o.id}/tracking`}>Track</Link>
                      </Button>
                    </div>
                  </div>
                ))}
                {orders.length === 0 && (
                  <p className="py-8 text-center text-14 text-[var(--muted)]">
                    No orders placed yet.{" "}
                    <Link href="/products" className="font-semibold text-[var(--accent)] hover:underline">
                      Browse wholesale building materials
                    </Link>
                    .
                  </p>
                )}
              </div>
            </Card>
          </RevealSection>
        </div>
      )}
    </BuyerShell>
  );
}
