"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

interface GrnRow {
  id: string;
  grnNumber: string;
  qualityStatus: string;
  receivedAt: string;
  purchaseOrder: { poNumber: string; supplier: { firmName: string } };
}

export default function AdminGrnPage() {
  const [grns, setGrns] = useState<GrnRow[]>([]);

  useEffect(() => {
    fetch("/api/admin/procurement/grn")
      .then((r) => (r.ok ? r.json() : { grns: [] }))
      .then((d) => setGrns(d.grns || []));
  }, []);

  return (
    <AdminShell activeKey="grn">
      <PageHeader
        title="Goods Received Notes (GRN)"
        description="Warehouse quality inspection logs against incoming factory POs."
      />
      <Card className="p-5 divide-y divide-neutral-100">
        {grns.map((g) => (
          <div key={g.id} className="flex items-center justify-between py-3 text-sm">
            <div>
              <div className="font-mono font-bold text-neutral-900">{g.grnNumber}</div>
              <div className="text-xs text-neutral-500">
                PO {g.purchaseOrder.poNumber} · {g.purchaseOrder.supplier.firmName} ·{" "}
                {formatDate(g.receivedAt)}
              </div>
            </div>
            <span className="rounded bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-700">
              {g.qualityStatus}
            </span>
          </div>
        ))}
        {grns.length === 0 && (
          <p className="py-8 text-center text-sm text-neutral-500">No GRNs recorded yet.</p>
        )}
      </Card>
    </AdminShell>
  );
}
