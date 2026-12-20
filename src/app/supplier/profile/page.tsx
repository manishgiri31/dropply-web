"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { toast } from "@/components/ui/toast";

export default function SupplierProfilePage() {
  const [status, setStatus] = useState("PENDING");
  const [last4, setLast4] = useState<string | null>(null);
  const [form, setForm] = useState({
    firmName: "",
    ownerName: "",
    website: "",
    bankName: "",
    bankHolderName: "",
    bankIfsc: "",
    bankAccountNumber: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/supplier/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.supplier) {
          const s = d.supplier;
          setStatus(s.status);
          setLast4(s.bankAccountLast4);
          setForm({
            firmName: s.firmName || "",
            ownerName: s.ownerName || "",
            website: s.website || "",
            bankName: s.bankName || "",
            bankHolderName: s.bankHolderName || "",
            bankIfsc: s.bankIfsc || "",
            bankAccountNumber: "",
          });
        }
      });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/supplier/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firmName: form.firmName,
          ownerName: form.ownerName,
          website: form.website,
          bankName: form.bankName,
          bankHolderName: form.bankHolderName,
          bankIfsc: form.bankIfsc,
          ...(form.bankAccountNumber ? { bankAccountNumber: form.bankAccountNumber } : {}),
        }),
      });
      if (res.ok) toast.success("Saved", "Supplier profile updated.");
      else toast.error("Failed", "Check profile details.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SupplierShell activeKey="profile">
      <PageHeader
        title="Supplier Bank & Firm Profile"
        description="Encrypted NEFT/RTGS settlement bank details and firm credentials."
      />
      <Card className="p-6 max-w-2xl space-y-4">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-mono text-neutral-600">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            {last4 ? `Linked Bank Ending ****${last4}` : "No bank linked yet"}
          </span>
          <StatusBadge domain="account" status={status} />
        </div>
        <form onSubmit={handleSave} className="space-y-3">
          <input
            value={form.firmName}
            onChange={(e) => setForm({ ...form, firmName: e.target.value })}
            placeholder="Firm Name"
            className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
          <input
            value={form.ownerName}
            onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
            placeholder="Owner Name"
            className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
          <input
            value={form.bankHolderName}
            onChange={(e) => setForm({ ...form, bankHolderName: e.target.value })}
            placeholder="Bank Account Holder"
            className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              value={form.bankName}
              onChange={(e) => setForm({ ...form, bankName: e.target.value })}
              placeholder="Bank Name"
              className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              value={form.bankIfsc}
              onChange={(e) => setForm({ ...form, bankIfsc: e.target.value.toUpperCase() })}
              placeholder="IFSC Code"
              className="rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
            />
          </div>
          <input
            value={form.bankAccountNumber}
            onChange={(e) => setForm({ ...form, bankAccountNumber: e.target.value })}
            placeholder="Enter new bank account number to rotate (AES-256 encrypted)"
            className="w-full rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
          />
          <Button type="submit" disabled={saving}>
            {saving ? "Encrypting..." : "Update Bank & Profile"}
          </Button>
        </form>
      </Card>
    </SupplierShell>
  );
}
