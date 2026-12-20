"use client";

import { useEffect, useState } from "react";
import { Truck } from "lucide-react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { toast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/utils";

interface SubOrderItem {
  id: string;
  subOrderNumber: string;
  status: string;
  supplierPayable: number;
  waybill: string | null;
  order: {
    orderNumber: string;
    shippingName: string;
    shippingCity: string;
    shippingPincode: string;
  };
  items: { productName: string; packLabel: string; packsQty: number }[];
}

export default function SupplierOrdersPage() {
  const [subOrders, setSubOrders] = useState<SubOrderItem[]>([]);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);

  async function loadSubOrders() {
    const res = await fetch("/api/supplier/sub-orders");
    if (res.ok) {
      const data = await res.json();
      setSubOrders(data.subOrders || []);
    }
  }

  useEffect(() => {
    loadSubOrders();
  }, []);

  async function handleDispatch(subOrderId: string) {
    setDispatchingId(subOrderId);
    try {
      const res = await fetch(`/api/supplier/sub-orders/${subOrderId}/dispatch`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Dispatch failed", data.error || "Check pickup warehouse");
        return;
      }
      toast.success("Manifested with Shiprocket", `AWB: ${data.waybill || "Assigned"}`);
      loadSubOrders();
    } finally {
      setDispatchingId(null);
    }
  }

  return (
    <SupplierShell activeKey="orders">
      <PageHeader
        title="Dispatch Queue (Sub-Orders)"
        description="Pack confirmed buyer orders and generate Shiprocket AWBs directly from your factory gate."
      />
      <div className="space-y-4">
        {subOrders.map((sub) => (
          <Card key={sub.id} className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-neutral-900">
                    {sub.subOrderNumber}
                  </span>
                  <StatusBadge domain="fulfillment" status={sub.status} />
                </div>
                <p className="mt-1 text-xs text-neutral-600">
                  Order {sub.order.orderNumber} → {sub.order.shippingName} ({sub.order.shippingCity} -{" "}
                  {sub.order.shippingPincode})
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono font-bold text-neutral-900">
                  Payable: {formatCurrency(sub.supplierPayable)}
                </span>
                {sub.waybill ? (
                  <span className="rounded bg-neutral-100 px-2.5 py-1 font-mono text-xs font-semibold text-neutral-800">
                    AWB: {sub.waybill}
                  </span>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => handleDispatch(sub.id)}
                    disabled={dispatchingId === sub.id}
                  >
                    <Truck className="mr-1.5 h-3.5 w-3.5" />
                    {dispatchingId === sub.id ? "Manifesting..." : "Dispatch via Shiprocket"}
                  </Button>
                )}
              </div>
            </div>
            <div className="mt-3 border-t border-neutral-100 pt-2 text-xs text-neutral-600">
              {sub.items.map((it, idx) => (
                <div key={idx}>
                  {it.productName} ({it.packLabel}) × {it.packsQty} boxes
                </div>
              ))}
            </div>
          </Card>
        ))}
        {subOrders.length === 0 && (
          <Card className="p-10 text-center text-sm text-neutral-500">
            No buyer sub-orders in your dispatch queue.
          </Card>
        )}
      </div>
    </SupplierShell>
  );
}
