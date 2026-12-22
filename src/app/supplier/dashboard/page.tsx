"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Boxes,
  Truck,
  IndianRupee,
  Warehouse,
  ClipboardCheck,
  UserCog,
  Plus,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberOdometer, RevealSection } from "@/components/motion/creative-effects";
import { EASE_EXPO } from "@/lib/motion";
import { formatCurrency, formatDate } from "@/lib/utils";

interface SupplierProduct {
  id: string;
  sku: string;
  name: string;
  isActive: boolean;
  category?: { name: string };
  variants: Array<{ id: string; stockPacks: number }>;
}

interface SupplierSubOrder {
  id: string;
  subOrderNumber: string;
  status: string;
  supplierPayable: number;
  createdAt: string;
  items?: Array<{ id: string; packsQty: number }>;
  order?: {
    orderNumber: string;
    shippingCity: string;
    shippingState: string;
    createdAt: string;
  };
}

interface LedgerEntry {
  id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  description: string | null;
  createdAt: string;
}

interface SupplierProfileData {
  firmName: string;
  ownerName: string;
  supplierCode: string;
  status: string;
  warehouses: Array<{ id: string; city: string; pincode: string }>;
  documents: Array<{ id: string }>;
}

export default function SupplierDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [supplier, setSupplier] = useState<SupplierProfileData | null>(null);
  const [products, setProducts] = useState<SupplierProduct[]>([]);
  const [subOrders, setSubOrders] = useState<SupplierSubOrder[]>([]);
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>([]);
  const [balance, setBalance] = useState(0);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const [pRes, sRes, prRes] = await Promise.all([
        fetch("/api/supplier/products", { cache: "no-store" }),
        fetch("/api/supplier/sub-orders", { cache: "no-store" }),
        fetch("/api/supplier/profile", { cache: "no-store" }),
      ]);

      if (pRes.status === 401 || sRes.status === 401 || prRes.status === 401) {
        router.push("/login?next=/supplier/dashboard");
        return;
      }

      if (!prRes.ok && !pRes.ok && !sRes.ok) {
        setLoadError(true);
        return;
      }

      const [p, s, pr] = await Promise.all([
        pRes.ok ? pRes.json() : { products: [] },
        sRes.ok ? sRes.json() : { subOrders: [], ledgerEntries: [], currentBalance: 0 },
        prRes.ok ? prRes.json() : null,
      ]);

      setProducts(p.products || []);
      setSubOrders(s.subOrders || []);
      setLedgerEntries(s.ledgerEntries || []);
      setBalance(s.currentBalance || 0);
      setSupplier(pr?.supplier || null);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const status = supplier?.status || "PENDING";
  const isApproved = status === "ACTIVE";
  const activeProductsCount = useMemo(
    () => products.filter((p) => p.isActive).length,
    [products]
  );

  const pendingDispatchCount = useMemo(
    () =>
      subOrders.filter((s) =>
        ["PENDING_PACKING", "READY_TO_DISPATCH"].includes(s.status)
      ).length,
    [subOrders]
  );

  const prioritizedSubOrders = useMemo(() => {
    const needsAction = subOrders.filter((s) =>
      ["PENDING_PACKING", "READY_TO_DISPATCH"].includes(s.status)
    );
    const others = subOrders.filter(
      (s) => !["PENDING_PACKING", "READY_TO_DISPATCH"].includes(s.status)
    );
    return [...needsAction, ...others].slice(0, 6);
  }, [subOrders]);

  const warehouseCount = supplier?.warehouses?.length ?? 0;

  return (
    <SupplierShell activeKey="dashboard">
      <PageHeader
        title="Supplier Operations Center"
        description="Manage zero-inventory building material listings, factory warehouses, and Shiprocket dispatches."
        actions={
          isApproved ? (
            <Button asChild variant="primary">
              <Link href="/supplier/products/new">
                <Plus size={15} /> List New Carton SKU
              </Link>
            </Button>
          ) : (
            <Button asChild variant="secondary">
              <Link href="/supplier/onboarding">Complete Onboarding</Link>
            </Button>
          )
        }
      />

      {loading ? (
        <div className="space-y-6">
          <Skeleton className="h-28 rounded-[18px]" />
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
          title="Could not load supplier workspace"
          description="There was a temporary issue loading your supplier data."
          action={
            <Button variant="primary" onClick={loadDashboard}>
              Retry
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Supplier Status & Welcome Banner */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_EXPO }}
            className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-6"
          >
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="flex items-start gap-3.5">
                {isApproved ? (
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--sig-ok-bg)] text-[var(--sig-ok-fg)]">
                    <CheckCircle2 size={20} />
                  </div>
                ) : status === "REJECTED" || status === "SUSPENDED" ? (
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--sig-danger-bg)] text-[var(--sig-danger-fg)]">
                    <AlertTriangle size={20} />
                  </div>
                ) : (
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--sig-warn-bg)] text-[var(--sig-warn-fg)]">
                    <Clock size={20} />
                  </div>
                )}

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-12 font-semibold text-[var(--accent)]">
                      {supplier?.supplierCode || "SUPPLIER"}
                    </span>
                    <StatusBadge domain="account" status={status} />
                  </div>
                  <h2 className="mt-1 text-lg font-semibold text-[var(--ink)]">
                    Welcome, {supplier?.ownerName || supplier?.firmName || "Supplier Partner"}
                  </h2>
                  <p className="mt-0.5 text-13 text-[var(--muted)]">
                    {isApproved
                      ? "Your factory account is active. You can list carton SKUs and dispatch sub-orders."
                      : status === "REJECTED" || status === "SUSPENDED"
                        ? "Your account is restricted. Review your KYC documents or contact the Dropply trade desk."
                        : "Account pending admin verification. Complete KYC onboarding and register your pickup warehouse."}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {!isApproved && (
                  <Button asChild size="sm" variant="primary">
                    <Link href="/supplier/onboarding">
                      <ClipboardCheck size={14} /> Onboarding
                    </Link>
                  </Button>
                )}
                <Button asChild size="sm" variant="secondary">
                  <Link href="/supplier/products">
                    <Boxes size={14} /> Catalog
                  </Link>
                </Button>
                <Button asChild size="sm" variant="secondary">
                  <Link href="/supplier/orders">
                    <Truck size={14} /> Dispatches
                  </Link>
                </Button>
                <Button asChild size="sm" variant="secondary">
                  <Link href="/supplier/warehouse">
                    <Warehouse size={14} /> Warehouse
                  </Link>
                </Button>
                <Button asChild size="sm" variant="secondary">
                  <Link href="/supplier/payments">
                    <IndianRupee size={14} /> Payouts
                  </Link>
                </Button>
                <Button asChild size="sm" variant="ghost">
                  <Link href="/supplier/profile">
                    <UserCog size={14} /> Profile
                  </Link>
                </Button>
              </div>
            </div>
          </motion.div>

          {/* Real Metrics */}
          <RevealSection>
            <StatGrid>
              <StatCard
                label={`Listed SKUs (${activeProductsCount} active)`}
                value={<NumberOdometer value={products.length} />}
                icon={Boxes}
              />
              <StatCard
                label={`Awaiting Dispatch (${subOrders.length} total)`}
                value={<NumberOdometer value={pendingDispatchCount} />}
                icon={Truck}
              />
              <StatCard
                label="Ledger Balance"
                value={formatCurrency(balance)}
                icon={IndianRupee}
              />
              <StatCard
                label="Pickup Warehouses"
                value={<NumberOdometer value={warehouseCount} />}
                icon={Warehouse}
              />
            </StatGrid>
          </RevealSection>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Orders Requiring Attention / Recent Sub-Orders */}
            <RevealSection className="lg:col-span-7">
              <Card className="h-full bg-[var(--surface)] p-5">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                    Sub-Orders &amp; Dispatch Queue
                  </h2>
                  <Link
                    href="/supplier/orders"
                    className="text-12 font-semibold text-[var(--accent)] hover:underline"
                  >
                    Manage Dispatch Queue &rsaquo;
                  </Link>
                </div>

                <div className="mt-3 divide-y divide-[var(--border-soft)]">
                  {prioritizedSubOrders.map((s) => {
                    const boxCount = s.items?.reduce((acc, it) => acc + it.packsQty, 0) ?? 0;
                    return (
                      <div
                        key={s.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-14"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold text-[var(--ink)]">
                              {s.subOrderNumber}
                            </span>
                            {s.order?.orderNumber && (
                              <span className="font-mono text-11 text-[var(--muted)]">
                                ({s.order.orderNumber})
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-12 text-[var(--muted)]">
                            {s.order ? `${s.order.shippingCity}, ${s.order.shippingState}` : "Warehouse dispatch"}
                            {boxCount > 0 ? ` · ${boxCount} boxes` : ""}
                            {s.createdAt ? ` · ${formatDate(s.createdAt)}` : ""}
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <StatusBadge domain="fulfillment" status={s.status} />
                          <span className="tnum font-mono font-semibold text-[var(--ink)]">
                            {formatCurrency(s.supplierPayable)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  {subOrders.length === 0 && (
                    <p className="py-8 text-center text-14 text-[var(--muted)]">
                      No factory sub-orders assigned yet.
                    </p>
                  )}
                </div>
              </Card>
            </RevealSection>

            {/* Recent Products & Inventory */}
            <RevealSection delay={0.05} className="lg:col-span-5">
              <Card className="h-full bg-[var(--surface)] p-5">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                    Catalog &amp; Stock
                  </h2>
                  <Link
                    href="/supplier/products"
                    className="text-12 font-semibold text-[var(--accent)] hover:underline"
                  >
                    All Products &rsaquo;
                  </Link>
                </div>

                <div className="mt-3 divide-y divide-[var(--border-soft)]">
                  {products.slice(0, 5).map((prod) => {
                    const totalStock = prod.variants.reduce((sum, v) => sum + v.stockPacks, 0);
                    return (
                      <div
                        key={prod.id}
                        className="flex items-center justify-between gap-3 py-3 text-13"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-[var(--ink)]">{prod.name}</div>
                          <div className="font-mono text-11 text-[var(--muted)]">
                            {prod.sku}
                            {prod.category?.name ? ` · ${prod.category.name}` : ""}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Badge
                            variant="tone"
                            tone={totalStock <= 0 ? "danger" : totalStock <= 5 ? "warn" : "ok"}
                          >
                            {totalStock} packs
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                  {products.length === 0 && (
                    <div className="py-8 text-center text-13 text-[var(--muted)]">
                      No carton SKUs listed yet.{" "}
                      {isApproved && (
                        <Link
                          href="/supplier/products/new"
                          className="font-semibold text-[var(--accent)] hover:underline"
                        >
                          List your first SKU
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              </Card>
            </RevealSection>
          </div>

          {/* Real Ledger Activity (shown only when real entries exist) */}
          {ledgerEntries.length > 0 && (
            <RevealSection delay={0.1}>
              <Card className="bg-[var(--surface)] p-5">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                    Recent Ledger Activity
                  </h2>
                  <Link
                    href="/supplier/payments"
                    className="text-12 font-semibold text-[var(--accent)] hover:underline"
                  >
                    Full Ledger &rsaquo;
                  </Link>
                </div>
                <div className="mt-3 divide-y divide-[var(--border-soft)]">
                  {ledgerEntries.slice(0, 5).map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-13"
                    >
                      <div>
                        <span className="font-mono text-12 font-semibold text-[var(--ink)]">
                          {entry.type}
                        </span>
                        {entry.description && (
                          <span className="ml-2 text-[var(--muted)]">{entry.description}</span>
                        )}
                        <div className="text-11 text-[var(--muted)]">
                          {formatDate(entry.createdAt)}
                        </div>
                      </div>
                      <div className="tnum font-mono font-semibold text-[var(--ink)]">
                        {formatCurrency(entry.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </RevealSection>
          )}
        </div>
      )}
    </SupplierShell>
  );
}
