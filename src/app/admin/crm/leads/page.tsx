"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { toast } from "@/components/ui/toast";

interface LeadRow {
  id: string;
  leadNumber: string;
  companyName: string;
  ownerName: string;
  phone: string;
  city: string;
  state: string;
  status: string;
  priority: string;
}

export default function AdminCrmLeadsPage() {
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [form, setForm] = useState({
    companyName: "",
    ownerName: "",
    email: "",
    phone: "",
    city: "",
    state: "Haryana",
  });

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

  async function createLead(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/crm/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      toast.success("Lead Created", form.companyName);
      setForm({ companyName: "", ownerName: "", email: "", phone: "", city: "", state: "Haryana" });
      load();
    } else {
      toast.error("Failed", "Enter valid lead details.");
    }
  }

  return (
    <AdminShell activeKey="leads">
      <PageHeader
        title="B2B Trade CRM Leads"
        description="Track hardware stores, interior contractors, and timber dealers in onboarding funnel."
      />
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <Card className="h-fit p-5">
          <h2 className="mb-3 text-sm font-bold uppercase text-neutral-900">Add Trade Lead</h2>
          <form onSubmit={createLead} className="space-y-3">
            <input
              required
              placeholder="Hardware / Plywood Firm"
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Contact Name"
              value={form.ownerName}
              onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              required
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="City"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="State"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>
            <Button type="submit" className="w-full">
              Add Lead
            </Button>
          </form>
        </Card>

        <Card className="p-5 divide-y divide-neutral-100">
          {leads.map((lead) => (
            <div key={lead.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <div>
                <div className="font-semibold text-neutral-900">
                  {lead.companyName} ({lead.leadNumber})
                </div>
                <div className="text-xs text-neutral-500">
                  {lead.ownerName} · {lead.phone} · {lead.city}, {lead.state}
                </div>
              </div>
              <StatusBadge domain="lead" status={lead.status} />
            </div>
          ))}
        </Card>
      </div>
    </AdminShell>
  );
}
