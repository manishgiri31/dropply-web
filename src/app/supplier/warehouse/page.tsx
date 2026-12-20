"use client";

import { useEffect, useState } from "react";
import { Warehouse as WarehouseIcon } from "lucide-react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { toast } from "@/components/ui/toast";

interface WarehouseRow {
  id: string;
  delhiveryName: string;
  contactName: string;
  phone: string;
  addressLine1: string;
  city: string;
  state: string;
  pincode: string;
  status: string;
}

export default function SupplierWarehousePage() {
  const [warehouses, setWarehouses] = useState<WarehouseRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    contactName: "",
    phone: "",
    addressLine1: "",
    city: "Yamunanagar",
    state: "Haryana",
    pincode: "135001",
  });

  async function loadWarehouses() {
    const res = await fetch("/api/supplier/warehouse");
    if (res.ok) {
      const data = await res.json();
      setWarehouses(data.warehouses || []);
    }
  }

  useEffect(() => {
    loadWarehouses();
  }, []);

  async function registerWarehouse(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/supplier/warehouse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Registration failed", data.error || "Check pincode & phone");
        return;
      }
      toast.success("Pickup Warehouse Registered", data.warehouse?.delhiveryName);
      loadWarehouses();
    } finally {
      setSaving(false);
    }
  }

  return (
    <SupplierShell activeKey="warehouse">
      <PageHeader
        title="Shiprocket Pickup Warehouses"
        description="Register your factory gate or dispatch godown so Shiprocket riders can collect cartons."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-neutral-900">
            Add Pickup Location
          </h2>
          <form onSubmit={registerWarehouse} className="space-y-3">
            <input
              required
              placeholder="Dispatch Manager Name"
              value={form.contactName}
              onChange={(e) => setForm({ ...form, contactName: e.target.value })}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="10-digit Mobile"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Full Factory / Godown Address"
              value={form.addressLine1}
              onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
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
              <input
                required
                maxLength={6}
                placeholder="PIN"
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                className="rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <Button type="submit" disabled={saving}>
              {saving ? "Syncing with Shiprocket..." : "Register Warehouse"}
            </Button>
          </form>
        </Card>

        <div className="space-y-3">
          {warehouses.map((w) => (
            <Card key={w.id} className="p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-mono font-bold text-neutral-900">
                  <WarehouseIcon className="h-4 w-4 text-[#DC2626]" />
                  <span>{w.delhiveryName}</span>
                </div>
                <StatusBadge domain="warehouse" status={w.status} />
              </div>
              <p className="mt-2 text-xs text-neutral-600">
                {w.addressLine1}, {w.city}, {w.state} - {w.pincode}
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                Contact: {w.contactName} ({w.phone})
              </p>
            </Card>
          ))}
        </div>
      </div>
    </SupplierShell>
  );
}
