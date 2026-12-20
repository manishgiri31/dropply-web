"use client";

import { useEffect, useState } from "react";
import { Shield, LogOut } from "lucide-react";
import { BuyerShell } from "@/components/buyer/buyer-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { toast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";

interface SessionItem {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  lastUsedAt: string;
}

export default function BuyerProfilePage() {
  const [form, setForm] = useState({
    ownerName: "",
    addressLine1: "",
    city: "",
    state: "",
    pincode: "",
    gstNumber: "",
    gstVerificationStatus: "UNVERIFIED",
  });
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/buyer/account").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/auth/sessions").then((r) => (r.ok ? r.json() : null)),
    ]).then(([bData, sData]) => {
      if (bData?.buyer) {
        const b = bData.buyer;
        setForm({
          ownerName: b.ownerName || "",
          addressLine1: b.addressLine1 || "",
          city: b.city || "",
          state: b.state || "",
          pincode: b.pincode || "",
          gstNumber: b.gstNumber || "",
          gstVerificationStatus: b.gstVerificationStatus || "UNVERIFIED",
        });
      }
      if (sData?.sessions) setSessions(sData.sessions);
    });
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/buyer/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) toast.success("Profile Updated", "Firm details saved.");
      else toast.error("Failed", "Check GSTIN (15 chars) & PIN code format.");
    } finally {
      setSaving(false);
    }
  }

  async function signOutAllDevices() {
    await fetch("/api/auth/logout-all", { method: "POST" });
    window.location.href = "/login";
  }

  return (
    <BuyerShell activeKey="profile">
      <PageHeader
        title="Firm Profile & Active Sessions"
        description="Manage delivery address, GSTIN status, and active security sessions."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-900">
              Trade Details
            </h2>
            <StatusBadge domain="gst" status={form.gstVerificationStatus} />
          </div>
          <form onSubmit={saveProfile} className="space-y-3">
            <input
              value={form.ownerName}
              onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
              placeholder="Proprietor / Director Name"
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              value={form.gstNumber}
              onChange={(e) => setForm({ ...form, gstNumber: e.target.value.toUpperCase() })}
              maxLength={15}
              placeholder="15-digit GSTIN"
              className="w-full rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
            />
            <input
              value={form.addressLine1}
              onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
              placeholder="Address"
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="City"
                className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
              />
              <input
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                placeholder="State"
                className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
              />
              <input
                value={form.pincode}
                maxLength={6}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                placeholder="PIN"
                className="rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Update Firm Details"}
            </Button>
          </form>
        </Card>

        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-neutral-900">
              <Shield className="h-4 w-4" /> Active Sessions ({sessions.length})
            </h2>
            <Button size="sm" variant="danger" onClick={signOutAllDevices}>
              <LogOut className="mr-1.5 h-3.5 w-3.5" /> Sign Out All
            </Button>
          </div>
          <div className="divide-y divide-neutral-100 text-xs">
            {sessions.map((s) => (
              <div key={s.id} className="py-2.5">
                <div className="font-mono text-neutral-800">
                  IP: {s.ipAddress || "127.0.0.1"} · Active {formatDate(s.lastUsedAt)}
                </div>
                <div className="truncate text-neutral-500">{s.userAgent || "Browser session"}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </BuyerShell>
  );
}
