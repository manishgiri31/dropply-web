"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Boxes, Truck, IndianRupee, Warehouse } from "lucide-react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatCurrency } from "@/lib/utils";

export default function SupplierDashboardPage() {
  const [productsCount, setProductsCount] = useState(0);
  const [subOrders, setSubOrders] = useState<{ id: string; subOrderNumber: string; status: string; supplierPayable: number }[]>([]);
  const [balance, setBalance] = useState(0);
  const [warehouseCount, setWarehouseCount] = useState(0);

  useEffect(() => {
    Promise.all([
      fetch("/api/supplier/products").then((r) => (r.ok ? r.json() : { products: [] })),
      fetch("/api/supplier/sub-orders").then((r) => (r.ok ? r.json() : { subOrders: [] })),
      fetch("/api/supplier/invoices").then((r) => (r.ok ? r.json() : { currentBalance: 0 })),
      fetch("/api/supplier/profile").then((r) => (r.ok ? r.json() : null)),
    ]).then(([p, s, i, pr]) => {
      setProductsCount((p.products || []).length);
      setSubOrders(s.subOrders || []);
      setBalance(i.currentBalance || 0);
      setWarehouseCount((pr?.supplier?.warehouses || []).length);
    });
  }, []);

  const pendingDispatch = subOrders.filter((s) =>
    ["PENDING_PACKING", "READY_TO_DISPATCH"].includes(s.status)
  ).length;

  return (
    <SupplierShell activeKey="dashboard">
      <PageHeader
        title="Supplier Operations Center"
        description="Manage zero-inventory building material listings, factory warehouses, and Shiprocket dispatches."
        actions={
          <Link href="/supplier/products/new">
            <Button>+ List New Carton SKU</Button>
          </Link>
        }
      />

      <StatGrid>
        <StatCard label="Listed SKUs" value={productsCount} icon={Boxes} />
        <StatCard label="Awaiting Dispatch" value={pendingDispatch} icon={Truck} />
        <StatCard label="Ledger Balance" value={formatCurrency(balance)} icon={IndianRupee} />
        <StatCard label="Active Warehouses" value={warehouseCount} icon={Warehouse} />
      </StatGrid>

      <Card className="mt-6 p-5">
        <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-900">
            Recent Sub-Orders to Dispatch
          </h2>
          <Link href="/supplier/orders" className="text-xs font-semibold underline text-neutral-700">
            Manage Dispatch Queue
          </Link>
        </div>
        <div className="mt-3 divide-y divide-neutral-100">
          {subOrders.slice(0, 6).map((s) => (
            <div key={s.id} className="flex items-center justify-between py-3 text-sm">
              <span className="font-mono font-semibold text-neutral-900">{s.subOrderNumber}</span>
              <div className="flex items-center gap-3">
                <StatusBadge domain="fulfillment" status={s.status} />
                <span className="font-mono text-neutral-800">{formatCurrency(s.supplierPayable)}</span>
              </div>
            </div>
          ))}
          {subOrders.length === 0 && (
            <p className="py-8 text-center text-sm text-neutral-500">
              No factory sub-orders assigned yet.
            </p>
          )}
        </div>
      </Card>
    </SupplierShell>
  );
}
