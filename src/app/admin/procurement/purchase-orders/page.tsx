"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatCurrency, formatDate } from "@/lib/utils";

interface PoRow {
  id: string;
  poNumber: string;
  status: string;
  grandTotal: number;
  deliveryDate: string;
  supplier: { firmName: string; supplierCode: string };
}

export default function AdminPurchaseOrdersPage() {
  const [pos, setPos] = useState<PoRow[]>([]);

  useEffect(() => {
    fetch("/api/admin/procurement/purchase-orders")
      .then((r) => (r.ok ? r.json() : { purchaseOrders: [] }))
      .then((d) => setPos(d.purchaseOrders || []));
  }, []);

  return (
    <AdminShell activeKey="po">
      <PageHeader
        title="Supplier Purchase Orders (PO)"
        description="Track factory POs issued for wholesale stock replenishment."
      />
      <Card className="p-5 divide-y divide-neutral-100">
        {pos.map((po) => (
          <div key={po.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
            <div>
              <div className="font-mono font-bold text-neutral-900">{po.poNumber}</div>
              <div className="text-xs text-neutral-500">
                {po.supplier.firmName} ({po.supplier.supplierCode}) · Delivery{" "}
                {formatDate(po.deliveryDate)}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge domain="po" status={po.status} />
              <span className="font-mono font-semibold">{formatCurrency(po.grandTotal)}</span>
            </div>
          </div>
        ))}
        {pos.length === 0 && (
          <p className="py-8 text-center text-sm text-neutral-500">
            No purchase orders issued yet.
          </p>
        )}
      </Card>
    </AdminShell>
  );
}
