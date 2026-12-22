"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ExternalLink,
  Info,
  LifeBuoy,
  MapPin,
  RotateCcw,
  Truck,
  Warehouse,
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
import { formatDate } from "@/lib/utils";

interface WarehouseItem {
  id: string;
  delhiveryName: string;
  addressLine1: string;
  city: string;
  state: string;
  pincode: string;
  status: string;
}

interface SubOrderShipment {
  id: string;
  subOrderNumber: string;
  status: string;
  waybill: string | null;
  courierName: string | null;
  trackingUrl: string | null;
  dispatchedAt: string | null;
}

export default function SupplierShippingPage() {
  const router = useRouter();
  const [warehouses, setWarehouses] = useState<WarehouseItem[]>([]);
  const [subOrders, setSubOrders] = useState<SubOrderShipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const loadShipping = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const [whRes, subRes] = await Promise.all([
        fetch("/api/supplier/warehouse", { cache: "no-store" }),
        fetch("/api/supplier/sub-orders", { cache: "no-store" }),
      ]);

      if (whRes.status === 401 || subRes.status === 401) {
        router.push("/login?next=/supplier/shipping");
        return;
      }
      if (!whRes.ok && !subRes.ok) {
        setLoadError(true);
        return;
      }

      const [whData, subData] = await Promise.all([
        whRes.ok ? whRes.json() : { warehouses: [] },
        subRes.ok ? subRes.json() : { subOrders: [] },
      ]);

      setWarehouses(whData.warehouses || []);
      setSubOrders(subData.subOrders || []);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadShipping();
  }, [loadShipping]);

  const manifestedShipments = useMemo(
    () =>
      subOrders
        .filter((s) => Boolean(s.waybill) || ["DISPATCHED", "DELIVERED"].includes(s.status))
        .slice(0, 8),
    [subOrders]
  );

  return (
    <SupplierShell activeKey="shipping">
      <PageHeader
        title="Shipping, Dispatch & Delivery"
        description="Review your registered pickup locations, Shiprocket dispatch workflow, and manifested shipments."
      />

      {loading ? (
        <div className="space-y-6">
          <Skeleton className="h-36 rounded-[18px]" />
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-64 rounded-[18px]" />
            <Skeleton className="h-64 rounded-[18px]" />
          </div>
        </div>
      ) : loadError ? (
        <EmptyState
          icon={RotateCcw}
          title="Could not load shipping overview"
          description="There was a temporary issue loading your warehouse and shipment records."
          action={
            <Button variant="primary" onClick={loadShipping}>
              Retry
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Platform vs Supplier Responsibilities */}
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
                  How Supplier Shipping &amp; Shiprocket Dispatch Work
                </h2>
                <ul className="list-disc space-y-1 pl-5 text-13 text-[var(--muted)]">
                  <li>
                    <strong className="text-[var(--ink)]">Pickup Locations:</strong> Register your factory or godown pincode in Pickup Warehouse so Shiprocket riders know where to collect cartons.
                  </li>
                  <li>
                    <strong className="text-[var(--ink)]">Dispatch &amp; AWB Manifest:</strong> Pack assigned cartons and manifest shipments directly from Dispatch Sub-Orders.
                  </li>
                  <li>
                    <strong className="text-[var(--ink)]">Platform Logistics Config:</strong> Courier integrations, freight slabs, and Shiprocket credentials are managed centrally by Dropply.
                  </li>
                </ul>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button asChild size="sm" variant="primary">
                    <Link href="/supplier/orders">
                      <Truck size={14} /> Open Dispatch Queue
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="secondary">
                    <Link href="/supplier/warehouse">
                      <Warehouse size={14} /> Manage Pickup Warehouses
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="secondary">
                    <Link href="/supplier/returns">
                      <RotateCcw size={14} /> Returns &amp; Cancellations
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="ghost">
                    <Link href="/supplier/support">
                      <LifeBuoy size={14} /> Help &amp; Support
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Registered Pickup Locations */}
            <RevealSection>
              <Card className="h-full bg-[var(--surface)] p-5">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                    Pickup Locations ({warehouses.length})
                  </h2>
                  <Link
                    href="/supplier/warehouse"
                    className="text-12 font-semibold text-[var(--accent)] hover:underline"
                  >
                    Add Location &rsaquo;
                  </Link>
                </div>

                <div className="mt-3 divide-y divide-[var(--border-soft)]">
                  {warehouses.map((w) => (
                    <div key={w.id} className="py-3.5 text-13">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-[var(--ink)]">
                          {w.delhiveryName}
                        </span>
                        <StatusBadge domain="warehouse" status={w.status} />
                      </div>
                      <p className="mt-1 flex items-start gap-1.5 text-12 text-[var(--muted)]">
                        <MapPin size={13} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                        <span>
                          {w.addressLine1}, {w.city}, {w.state} – {w.pincode}
                        </span>
                      </p>
                    </div>
                  ))}
                  {warehouses.length === 0 && (
                    <p className="py-8 text-center text-13 text-[var(--muted)]">
                      No pickup warehouses registered yet.{" "}
                      <Link
                        href="/supplier/warehouse"
                        className="font-semibold text-[var(--accent)] hover:underline"
                      >
                        Register a warehouse
                      </Link>
                      .
                    </p>
                  )}
                </div>
              </Card>
            </RevealSection>

            {/* Recent Manifested Shipments */}
            <RevealSection delay={0.05}>
              <Card className="h-full bg-[var(--surface)] p-5">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                    Manifested Shipments ({manifestedShipments.length})
                  </h2>
                  <Link
                    href="/supplier/orders"
                    className="text-12 font-semibold text-[var(--accent)] hover:underline"
                  >
                    View All &rsaquo;
                  </Link>
                </div>

                <div className="mt-3 divide-y divide-[var(--border-soft)]">
                  {manifestedShipments.map((s) => (
                    <div
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3.5 text-12"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-[var(--ink)]">
                            {s.subOrderNumber}
                          </span>
                          <StatusBadge domain="fulfillment" status={s.status} />
                        </div>
                        <div className="mt-1 font-mono text-[var(--muted)]">
                          {s.waybill ? `AWB: ${s.waybill}` : "Awaiting AWB"}
                          {s.courierName ? ` · ${s.courierName}` : ""}
                          {s.dispatchedAt ? ` · ${formatDate(s.dispatchedAt)}` : ""}
                        </div>
                      </div>
                      {s.trackingUrl && (
                        <Button asChild size="xs" variant="secondary">
                          <a href={s.trackingUrl} target="_blank" rel="noopener noreferrer">
                            Track <ExternalLink size={11} />
                          </a>
                        </Button>
                      )}
                    </div>
                  ))}
                  {manifestedShipments.length === 0 && (
                    <p className="py-8 text-center text-13 text-[var(--muted)]">
                      No manifested shipments yet. Dispatched sub-orders appear here once an AWB is generated.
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
