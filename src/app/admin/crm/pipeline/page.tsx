"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";

interface LeadRow {
  id: string;
  leadNumber: string;
  companyName: string;
  city: string;
  status: string;
}

const STAGES = ["NEW", "CONTACTED", "INTERESTED", "NEGOTIATION", "CONVERTED"] as const;

export default function AdminCrmPipelinePage() {
  const [leads, setLeads] = useState<LeadRow[]>([]);

  async function load() {
    const res = await fetch("/api/admin/crm/leads");
    if (res.ok) {
      const data = await res.json();
      setLeads(data.leads || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function moveStage(id: string, status: string) {
    await fetch(`/api/admin/crm/leads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  return (
    <AdminShell activeKey="pipeline">
      <PageHeader
        title="B2B Trade Sales Pipeline"
        description="Advance dealers & contractors across verification stages."
      />
      <div className="grid gap-4 md:grid-cols-5">
        {STAGES.map((stage) => {
          const items = leads.filter((l) => l.status === stage);
          return (
            <div key={stage} className="rounded-lg border border-neutral-200 bg-neutral-50 p-3">
              <div className="mb-3 flex items-center justify-between text-xs font-bold uppercase text-neutral-700">
                <span>{stage}</span>
                <span className="font-mono">{items.length}</span>
              </div>
              <div className="space-y-2">
                {items.map((lead) => (
                  <Card key={lead.id} className="p-3 text-xs space-y-2">
                    <div className="font-semibold text-neutral-900">{lead.companyName}</div>
                    <div className="text-neutral-500">{lead.city}</div>
                    <select
                      value={lead.status}
                      onChange={(e) => moveStage(lead.id, e.target.value)}
                      className="w-full rounded border border-neutral-200 px-1.5 py-1 text-[11px]"
                    >
                      {STAGES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </Card>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </AdminShell>
  );
}
