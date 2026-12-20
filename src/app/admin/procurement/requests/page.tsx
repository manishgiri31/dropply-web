"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { toast } from "@/components/ui/toast";

interface PrRow {
  id: string;
  requestNumber: string;
  title: string;
  departmentCode: string;
  urgency: string;
  status: string;
  items: { description: string; quantity: number; unit: string }[];
}

export default function AdminPurchaseRequestsPage() {
  const [requests, setRequests] = useState<PrRow[]>([]);
  const [title, setTitle] = useState("");
  const [itemDesc, setItemDesc] = useState("");
  const [qty, setQty] = useState(50);

  async function load() {
    const res = await fetch("/api/admin/procurement/requests");
    if (res.ok) {
      const data = await res.json();
      setRequests(data.requests || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createPr(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/procurement/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        items: [{ description: itemDesc, quantity: qty, unit: "BOX" }],
      }),
    });
    if (res.ok) {
      toast.success("Purchase Request Created");
      setTitle("");
      setItemDesc("");
      load();
    }
  }

  return (
    <AdminShell activeKey="pr">
      <PageHeader
        title="Internal Purchase Requests (PR)"
        description="Log procurement requisitions for bulk plywood or hardware replenishment."
      />
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <Card className="h-fit p-5">
          <form onSubmit={createPr} className="space-y-3">
            <input
              required
              placeholder="Requisition Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Item / Carton Spec"
              value={itemDesc}
              onChange={(e) => setItemDesc(e.target.value)}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              required
              type="number"
              value={qty}
              onChange={(e) => setQty(Number(e.target.value))}
              placeholder="Box Qty"
              className="w-full rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
            />
            <Button type="submit" className="w-full">
              Submit PR
            </Button>
          </form>
        </Card>
        <Card className="p-5 divide-y divide-neutral-100">
          {requests.map((r) => (
            <div key={r.id} className="flex items-center justify-between py-3 text-sm">
              <div>
                <div className="font-semibold text-neutral-900">
                  {r.requestNumber} · {r.title}
                </div>
                <div className="text-xs text-neutral-500">
                  {r.items[0]?.description} × {r.items[0]?.quantity} {r.items[0]?.unit}
                </div>
              </div>
              <StatusBadge domain="pr" status={r.status} />
            </div>
          ))}
        </Card>
      </div>
    </AdminShell>
  );
}
