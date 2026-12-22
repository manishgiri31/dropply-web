"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  MapPin,
  Phone,
  Plus,
  RotateCcw,
  User,
  Warehouse as WarehouseIcon,
} from "lucide-react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "@/components/ui/toast";
import { EASE_EXPO } from "@/lib/motion";
import { formatDate } from "@/lib/utils";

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
  isActive?: boolean;
  createdAt?: string;
}

export default function SupplierWarehousePage() {
  const router = useRouter();
  const [warehouses, setWarehouses] = useState<WarehouseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState({
    contactName: "",
    phone: "",
    addressLine1: "",
    city: "Yamunanagar",
    state: "Haryana",
    pincode: "135001",
  });

  const loadWarehouses = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await fetch("/api/supplier/warehouse", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login?next=/supplier/warehouse");
        return;
      }
      if (!res.ok) {
        setLoadError(true);
        return;
      }
      const data = await res.json();
      setWarehouses(data.warehouses || []);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadWarehouses();
  }, [loadWarehouses]);

  async function registerWarehouse(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const cleanPhone = form.phone.replace(/\D/g, "").slice(-10);
    const cleanPin = form.pincode.replace(/\D/g, "");

    if (form.contactName.trim().length < 2) {
      setFormError("Dispatch manager name must be at least 2 characters.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setFormError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (form.addressLine1.trim().length < 8) {
      setFormError("Enter a complete factory/godown address (at least 8 characters).");
      return;
    }
    if (!/^\d{6}$/.test(cleanPin)) {
      setFormError("Enter a valid 6-digit PIN code.");
      return;
    }
    if (saving) return;

    setSaving(true);
    try {
      const res = await fetch("/api/supplier/warehouse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactName: form.contactName.trim(),
          phone: cleanPhone,
          addressLine1: form.addressLine1.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: cleanPin,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Check pincode & phone number.";
        setFormError(msg);
        toast.error("Registration failed", msg);
        return;
      }
      toast.success("Pickup Warehouse Registered", data.warehouse?.delhiveryName);
      setForm({
        contactName: "",
        phone: "",
        addressLine1: "",
        city: "Yamunanagar",
        state: "Haryana",
        pincode: "135001",
      });
      await loadWarehouses();
    } catch {
      setFormError("Network error while registering warehouse.");
      toast.error("Network error", "Could not register warehouse.");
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

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-96 rounded-[18px]" />
          <div className="space-y-4">
            <Skeleton className="h-32 rounded-[18px]" />
            <Skeleton className="h-32 rounded-[18px]" />
          </div>
        </div>
      ) : loadError ? (
        <EmptyState
          icon={RotateCcw}
          title="Could not load warehouses"
          description="There was a temporary issue loading your registered pickup locations."
          action={
            <Button variant="primary" onClick={loadWarehouses}>
              Retry
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Add Pickup Location Form */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: EASE_EXPO }}
          >
            <Card className="bg-[var(--surface)] p-6">
              <h2 className="mb-1 text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                Add Pickup Location
              </h2>
              <p className="mb-5 text-12 text-[var(--muted)]">
                Each pincode gets a unique pickup tag linked to your supplier account.
              </p>

              {formError && (
                <div
                  role="alert"
                  className="mb-4 rounded-[10px] border border-[var(--sig-danger-bd)] bg-[var(--sig-danger-bg)] px-3.5 py-2.5 text-12 font-semibold text-[var(--sig-danger-fg)]"
                >
                  {formError}
                </div>
              )}

              <form onSubmit={registerWarehouse} className="space-y-4">
                <div>
                  <Label required htmlFor="wh-contact">Dispatch Manager Name</Label>
                  <Input
                    id="wh-contact"
                    required
                    placeholder="Rajesh Kumar"
                    value={form.contactName}
                    onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                  />
                </div>
                <div>
                  <Label required htmlFor="wh-phone">10-Digit Mobile</Label>
                  <Input
                    id="wh-phone"
                    required
                    type="tel"
                    maxLength={10}
                    placeholder="9812000000"
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })
                    }
                    className="font-mono"
                  />
                </div>
                <div>
                  <Label required htmlFor="wh-addr">Full Factory / Godown Address</Label>
                  <Input
                    id="wh-addr"
                    required
                    placeholder="Plot 14, Industrial Area, Jagadhri Road"
                    value={form.addressLine1}
                    onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <Label required htmlFor="wh-city">City</Label>
                    <Input
                      id="wh-city"
                      required
                      placeholder="Yamunanagar"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label required htmlFor="wh-state">State</Label>
                    <Input
                      id="wh-state"
                      required
                      placeholder="Haryana"
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label required htmlFor="wh-pin">PIN Code</Label>
                    <Input
                      id="wh-pin"
                      required
                      maxLength={6}
                      placeholder="135001"
                      value={form.pincode}
                      onChange={(e) =>
                        setForm({ ...form, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) })
                      }
                      className="font-mono"
                    />
                  </div>
                </div>
                <Button type="submit" variant="primary" size="lg" block loading={saving}>
                  <Plus size={16} />
                  {saving ? "Registering Warehouse..." : "Register Pickup Warehouse"}
                </Button>
              </form>
            </Card>
          </motion.div>

          {/* Registered Warehouses List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                Registered Locations ({warehouses.length})
              </h2>
            </div>

            {warehouses.length === 0 ? (
              <EmptyState
                icon={WarehouseIcon}
                title="No pickup warehouses registered"
                description="Register your first factory or godown address on the left so sub-orders can be manifested for pickup."
              />
            ) : (
              warehouses.map((w, idx) => (
                <motion.div
                  key={w.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.3,
                    delay: Math.min(idx * 0.05, 0.25),
                    ease: EASE_EXPO,
                  }}
                >
                  <Card className="bg-[var(--surface)] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-soft)] pb-3">
                      <div className="flex items-center gap-2 font-mono font-semibold text-[var(--ink)]">
                        <WarehouseIcon className="h-4 w-4 text-[var(--accent)]" />
                        <span>{w.delhiveryName}</span>
                      </div>
                      <StatusBadge domain="warehouse" status={w.status} />
                    </div>
                    <div className="mt-3 space-y-1.5 text-13 text-[var(--muted)]">
                      <p className="flex items-start gap-2">
                        <MapPin size={14} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                        <span>
                          {w.addressLine1}, {w.city}, {w.state} – {w.pincode}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <User size={14} className="shrink-0 text-[var(--muted)]" />
                        <span>{w.contactName}</span>
                        <span aria-hidden="true">·</span>
                        <Phone size={13} className="shrink-0 text-[var(--muted)]" />
                        <span className="font-mono">{w.phone}</span>
                      </p>
                      {w.createdAt && (
                        <p className="text-11 text-[var(--muted)]">
                          Registered {formatDate(w.createdAt)}
                        </p>
                      )}
                    </div>
                  </Card>
                </motion.div>
              ))
            )}
          </div>
        </div>
      )}
    </SupplierShell>
  );
}
