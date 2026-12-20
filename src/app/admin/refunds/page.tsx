"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { toast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/utils";

interface CancelRow {
  id: string;
  stage: string;
  feeAmount: number;
  refundAmount: number;
  refundStatus: string;
  order: { orderNumber: string; grandTotal: number; buyer: { firmName: string } };
}

export default function AdminRefundsPage() {
  const [rows, setRows] = useState<CancelRow[]>([]);

  async function load() {
    const res = await fetch("/api/admin/refunds");
    if (res.ok) {
      const data = await res.json();
      setRows(data.cancellations || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function markProcessed(id: string) {
    await fetch("/api/admin/refunds", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, refundStatus: "PROCESSED" }),
    });
    toast.success("Refund Settled", "Marked PROCESSED.");
    load();
  }

  return (
    <AdminShell activeKey="refunds">
      <PageHeader
        title="Order Cancellations & Refunds"
        description="Review pre-ship/post-ship cancellation fees and Razorpay/UPI refund settlement."
      />
      <Card className="p-5 divide-y divide-neutral-100">
        {rows.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
            <div>
              <div className="font-mono font-bold text-neutral-900">
                {r.order.orderNumber} · {r.order.buyer.firmName}
              </div>
              <div className="text-xs text-neutral-500">
                Stage: {r.stage} · Fee: {formatCurrency(r.feeAmount)} · Net Refund:{" "}
                {formatCurrency(r.refundAmount)}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge domain="refund" status={r.refundStatus} />
              {r.refundStatus !== "PROCESSED" && (
                <Button size="sm" onClick={() => markProcessed(r.id)}>
                  Mark Refunded
                </Button>
              )}
            </div>
          </div>
        ))}
        {rows.length === 0 && (
          <p className="py-8 text-center text-sm text-neutral-500">No cancelled orders.</p>
        )}
      </Card>
    </AdminShell>
  );
}
