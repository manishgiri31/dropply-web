"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/utils";

interface SchemeRow {
  id: string;
  name: string;
  code: string;
  benefitPercent: number;
  minOrderValue: number;
  isActive: boolean;
  _count: { redemptions: number };
}

export default function AdminSchemesPage() {
  const [schemes, setSchemes] = useState<SchemeRow[]>([]);
  const [form, setForm] = useState({
    name: "",
    code: "",
    benefitPercent: 18,
    minOrderValue: 25000,
    startsAt: new Date().toISOString().slice(0, 10),
    endsAt: new Date(Date.now() + 90 * 86400_000).toISOString().slice(0, 10),
  });

  async function load() {
    const res = await fetch("/api/admin/schemes");
    if (res.ok) {
      const data = await res.json();
      setSchemes(data.schemes || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createScheme(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/schemes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      toast.success("Scheme Created", form.code.toUpperCase());
      load();
    } else {
      toast.error("Failed", "Check unique scheme code.");
    }
  }

  async function toggleActive(id: string, isActive: boolean) {
    await fetch(`/api/admin/schemes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !isActive }),
    });
    load();
  }

  return (
    <AdminShell activeKey="schemes">
      <PageHeader
        title="GST Benefit Volume Schemes"
        description="Configure Section 15(3) bonus free-goods trade slabs for wholesale buyers."
      />
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <Card className="h-fit p-5">
          <h2 className="mb-3 text-sm font-bold uppercase text-neutral-900">New Trade Scheme</h2>
          <form onSubmit={createScheme} className="space-y-3">
            <input
              required
              placeholder="Scheme Title"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Code (e.g. PLYWOOD-BONUS-18)"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={form.benefitPercent}
                onChange={(e) => setForm({ ...form, benefitPercent: Number(e.target.value) })}
                placeholder="Benefit %"
                className="rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
              />
              <input
                type="number"
                value={form.minOrderValue}
                onChange={(e) => setForm({ ...form, minOrderValue: Number(e.target.value) })}
                placeholder="Min Order (Rs)"
                className="rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <Button type="submit" className="w-full">
              Launch Scheme
            </Button>
          </form>
        </Card>

        <div className="space-y-3">
          {schemes.map((s) => (
            <Card key={s.id} className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <div className="font-semibold text-neutral-900">{s.name}</div>
                <div className="font-mono text-xs text-neutral-500">
                  {s.code} · {s.benefitPercent}% benefit · Min {formatCurrency(s.minOrderValue)} ·{" "}
                  {s._count.redemptions} redemption(s)
                </div>
              </div>
              <Button
                size="sm"
                variant={s.isActive ? "secondary" : "primary"}
                onClick={() => toggleActive(s.id, s.isActive)}
              >
                {s.isActive ? "Pause" : "Activate"}
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
