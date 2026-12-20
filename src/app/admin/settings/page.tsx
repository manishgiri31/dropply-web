"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

interface SettingRow {
  key: string;
  value: string;
}

export default function AdminSettingsPage() {
  const [preShip, setPreShip] = useState(2.0);
  const [postShip, setPostShip] = useState(20.0);
  const [settings, setSettings] = useState<SettingRow[]>([]);
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await fetch("/api/admin/settings");
    if (res.ok) {
      const data = await res.json();
      setSettings(data.settings || []);
      if (data.cancellationPolicy) {
        setPreShip(data.cancellationPolicy.preShipChargePercent);
        setPostShip(data.cancellationPolicy.postShipChargePercent);
      }
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function savePolicy(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preShipChargePercent: Number(preShip),
          postShipChargePercent: Number(postShip),
        }),
      });
      if (res.ok) toast.success("Policy Updated", "Cancellation percentages saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell activeKey="settings">
      <PageHeader
        title="Platform Settings & Cancellation Policy"
        description="Configure Haryana 06 seller identity, pricing defaults, and cancellation percentages."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="mb-4 text-sm font-bold uppercase text-neutral-900">
            Cancellation Fee Policy
          </h2>
          <form onSubmit={savePolicy} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-neutral-700">
                Pre-Ship Charge (%)
              </label>
              <input
                type="number"
                step="0.1"
                value={preShip}
                onChange={(e) => setPreShip(Number(e.target.value))}
                className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-neutral-700">
                Post-Ship Charge (%)
              </label>
              <input
                type="number"
                step="0.1"
                value={postShip}
                onChange={(e) => setPostShip(Number(e.target.value))}
                className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Update Cancellation Policy"}
            </Button>
          </form>
        </Card>

        <Card className="p-6">
          <h2 className="mb-4 text-sm font-bold uppercase text-neutral-900">
            System Settings Snapshot
          </h2>
          <div className="divide-y divide-neutral-100 text-xs">
            {settings.map((s) => (
              <div key={s.key} className="flex justify-between py-2">
                <span className="font-mono text-neutral-600">{s.key}</span>
                <span className="font-semibold text-neutral-900">{s.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AdminShell>
  );
}
