"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag, Package, Users, Factory } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function AdminDashboardPage() {
  const [counts, setCounts] = useState({
    orders: 0,
    products: 0,
    buyers: 0,
    suppliers: 0,
    leads: 0,
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/orders").then((r) => (r.ok ? r.json() : { orders: [] })),
      fetch("/api/admin/products").then((r) => (r.ok ? r.json() : { products: [] })),
      fetch("/api/admin/buyers").then((r) => (r.ok ? r.json() : { buyers: [] })),
      fetch("/api/admin/suppliers").then((r) => (r.ok ? r.json() : { suppliers: [] })),
      fetch("/api/admin/crm/leads").then((r) => (r.ok ? r.json() : { leads: [] })),
    ]).then(([o, p, b, s, l]) => {
      setCounts({
        orders: (o.orders || []).length,
        products: (p.products || []).length,
        buyers: (b.buyers || []).length,
        suppliers: (s.suppliers || []).length,
        leads: (l.leads || []).length,
      });
    });
  }, []);

  return (
    <AdminShell activeKey="dashboard">
      <PageHeader
        title="Dropply Operations Command"
        description="Unified multi-vendor dropshipping, GST billing, CRM, and procurement control."
        actions={
          <div className="flex gap-2">
            <Link href="/admin">
              <Button variant="secondary">UPI &amp; Payout Queue</Button>
            </Link>
            <Link href="/admin/products/import">
              <Button>Bulk Import SKUs</Button>
            </Link>
          </div>
        }
      />

      <StatGrid>
        <StatCard label="Wholesale Orders" value={counts.orders} icon={ShoppingBag} />
        <StatCard label="Building Material SKUs" value={counts.products} icon={Package} />
        <StatCard label="B2B Buyers" value={counts.buyers} icon={Users} />
        <StatCard label="Factory Suppliers" value={counts.suppliers} icon={Factory} />
      </StatGrid>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Card className="p-5">
          <h2 className="text-sm font-bold text-neutral-900">CRM Lead Pipeline</h2>
          <p className="mt-1 text-xs text-neutral-500">
            {counts.leads} active hardware &amp; contractor trade leads tracked.
          </p>
          <Link href="/admin/crm/pipeline" className="mt-3 inline-block text-xs font-semibold underline">
            Open Kanban Pipeline →
          </Link>
        </Card>
        <Card className="p-5">
          <h2 className="text-sm font-bold text-neutral-900">GST Benefit Schemes</h2>
          <p className="mt-1 text-xs text-neutral-500">
            Configure Section 15(3) bonus free-goods trade slabs.
          </p>
          <Link href="/admin/schemes" className="mt-3 inline-block text-xs font-semibold underline">
            Manage Schemes →
          </Link>
        </Card>
        <Card className="p-5">
          <h2 className="text-sm font-bold text-neutral-900">Procurement PR → PO → GRN</h2>
          <p className="mt-1 text-xs text-neutral-500">
            Issue supplier purchase orders and log factory goods receipts.
          </p>
          <Link href="/admin/procurement/purchase-orders" className="mt-3 inline-block text-xs font-semibold underline">
            Open Procurement →
          </Link>
        </Card>
      </div>
    </AdminShell>
  );
}
