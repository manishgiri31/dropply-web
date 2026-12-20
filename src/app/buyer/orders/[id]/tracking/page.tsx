"use client";

import { useEffect, useState, use } from "react";
import { Truck, MapPin } from "lucide-react";
import { BuyerShell } from "@/components/buyer/buyer-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate } from "@/lib/utils";

interface TrackingSubOrder {
  id: string;
  subOrderNumber: string;
  status: string;
  waybill: string | null;
  supplier: { firmName: string };
  warehouse: { city: string; pincode: string };
  liveTracking: {
    status: string;
    currentLocation: string;
    estimatedDelivery: string | null;
    events: { status: string; location: string; activity: string; timestamp: string }[];
  } | null;
}

export default function BuyerOrderTrackingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [orderNumber, setOrderNumber] = useState("");
  const [subOrders, setSubOrders] = useState<TrackingSubOrder[]>([]);

  useEffect(() => {
    fetch(`/api/orders/${id}/tracking`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setOrderNumber(d.orderNumber || "");
          setSubOrders(d.subOrders || []);
        }
      });
  }, [id]);

  return (
    <BuyerShell activeKey="orders">
      <PageHeader
        title={`Live Shiprocket Tracking · ${orderNumber}`}
        description="Real-time carton scans across factory pickup warehouses."
      />
      <div className="space-y-6">
        {subOrders.map((sub) => (
          <Card key={sub.id} className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-[#DC2626]" />
                  <span className="font-mono font-bold text-neutral-900">
                    {sub.subOrderNumber}
                  </span>
                  <StatusBadge domain="fulfillment" status={sub.status} />
                </div>
                <p className="mt-1 text-xs text-neutral-500">
                  Origin: {sub.supplier.firmName} ({sub.warehouse.city} - {sub.warehouse.pincode})
                  {sub.waybill && ` · AWB ${sub.waybill}`}
                </p>
              </div>
              {sub.liveTracking?.currentLocation && (
                <div className="flex items-center gap-1.5 text-xs font-medium text-neutral-700">
                  <MapPin className="h-3.5 w-3.5 text-[#DC2626]" />
                  <span>{sub.liveTracking.currentLocation}</span>
                </div>
              )}
            </div>

            <div className="mt-4 space-y-3">
              {sub.liveTracking?.events?.length ? (
                sub.liveTracking.events.map((ev, idx) => (
                  <div key={idx} className="flex items-start gap-3 text-xs">
                    <div className="mt-1 h-2 w-2 rounded-full bg-neutral-900 shrink-0" />
                    <div>
                      <div className="font-semibold text-neutral-900">
                        {ev.status} — {ev.location}
                      </div>
                      <div className="text-neutral-500">
                        {ev.activity} · {ev.timestamp ? formatDate(ev.timestamp) : ""}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-neutral-500">
                  {sub.waybill
                    ? "AWB assigned. Awaiting first Shiprocket facility scan."
                    : "Pending supplier packing & Shiprocket manifest."}
                </p>
              )}
            </div>
          </Card>
        ))}
      </div>
    </BuyerShell>
  );
}
