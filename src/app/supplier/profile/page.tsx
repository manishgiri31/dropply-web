"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  KeyRound,
  Lock,
  LogOut,
  RotateCcw,
  Shield,
  ShieldCheck,
  Warehouse,
} from "lucide-react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { EASE_EXPO } from "@/lib/motion";
import { formatDate } from "@/lib/utils";

interface SessionItem {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  lastUsedAt: string;
}

interface EditableProfile {
  firmName: string;
  ownerName: string;
  businessType: string;
  website: string;
  bankName: string;
  bankHolderName: string;
  bankIfsc: string;
  bankAccountNumber: string;
}

export default function SupplierProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [status, setStatus] = useState("PENDING");
  const [supplierCode, setSupplierCode] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [gstVerified, setGstVerified] = useState(false);
  const [panNumber, setPanNumber] = useState("");
  const [last4, setLast4] = useState<string | null>(null);
  const [docCount, setDocCount] = useState(0);
  const [warehouseCount, setWarehouseCount] = useState(0);
  const [sessions, setSessions] = useState<SessionItem[]>([]);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);
  const [signingOutAll, setSigningOutAll] = useState(false);

  const [form, setForm] = useState<EditableProfile>({
    firmName: "",
    ownerName: "",
    businessType: "",
    website: "",
    bankName: "",
    bankHolderName: "",
    bankIfsc: "",
    bankAccountNumber: "",
  });
  const [initialForm, setInitialForm] = useState<EditableProfile | null>(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const [pRes, sRes] = await Promise.all([
        fetch("/api/supplier/profile", { cache: "no-store" }),
        fetch("/api/auth/sessions", { cache: "no-store" }),
      ]);

      if (pRes.status === 401) {
        router.push("/login?next=/supplier/profile");
        return;
      }
      if (!pRes.ok) {
        setLoadError(true);
        return;
      }

      const d = await pRes.json();
      const sData = sRes.ok ? await sRes.json() : null;

      if (d?.supplier) {
        const s = d.supplier;
        setStatus(s.status || "PENDING");
        setSupplierCode(s.supplierCode || "");
        setGstNumber(s.gstNumber || "");
        setGstVerified(Boolean(s.gstVerified));
        setPanNumber(s.panNumber || "");
        setLast4(s.bankAccountLast4 || null);
        setDocCount((s.documents || []).length);
        setWarehouseCount((s.warehouses || []).length);

        const loaded: EditableProfile = {
          firmName: s.firmName || "",
          ownerName: s.ownerName || "",
          businessType: s.businessType || "",
          website: s.website || "",
          bankName: s.bankName || "",
          bankHolderName: s.bankHolderName || "",
          bankIfsc: s.bankIfsc || "",
          bankAccountNumber: "",
        };
        setForm(loaded);
        setInitialForm(loaded);
      }

      if (sData?.sessions) setSessions(sData.sessions);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (form.firmName.trim().length < 2 || form.ownerName.trim().length < 2) {
      toast.error("Invalid details", "Firm name and owner name must be at least 2 characters.");
      return;
    }
    if (form.bankAccountNumber.trim() && form.bankAccountNumber.trim().length < 6) {
      toast.error("Invalid account number", "Bank account number must be at least 6 digits.");
      return;
    }
    if (saving) return;

    setSaving(true);
    try {
      const res = await fetch("/api/supplier/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firmName: form.firmName.trim(),
          ownerName: form.ownerName.trim(),
          businessType: form.businessType.trim() || undefined,
          website: form.website.trim(),
          bankName: form.bankName.trim(),
          bankHolderName: form.bankHolderName.trim(),
          bankIfsc: form.bankIfsc.trim().toUpperCase(),
          ...(form.bankAccountNumber.trim()
            ? { bankAccountNumber: form.bankAccountNumber.trim() }
            : {}),
        }),
      });
      if (res.ok) {
        toast.success("Saved", "Supplier profile and bank details updated.");
        setEditing(false);
        await loadProfile();
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error("Failed", err.error || "Check profile details.");
      }
    } catch {
      toast.error("Network error", "Could not save profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogoutAll() {
    setSigningOutAll(true);
    try {
      await fetch("/api/auth/logout-all", { method: "POST" });
      window.location.href = "/login";
    } finally {
      setSigningOutAll(false);
    }
  }

  return (
    <SupplierShell activeKey="profile">
      <PageHeader
        title="Supplier Bank & Firm Profile"
        description="Manage business identity, encrypted NEFT/RTGS payout details, and active sessions."
      />

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-96 rounded-[18px]" />
          <Skeleton className="h-96 rounded-[18px]" />
        </div>
      ) : loadError ? (
        <EmptyState
          icon={RotateCcw}
          title="Could not load supplier profile"
          description="There was a temporary issue loading your supplier account."
          action={
            <Button variant="primary" onClick={loadProfile}>
              Retry
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Verification & Account Overview Banner */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: EASE_EXPO }}
            className="flex flex-wrap items-center justify-between gap-4 rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5"
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-13 font-semibold text-[var(--accent)]">
                {supplierCode || "SUPPLIER"}
              </span>
              <StatusBadge domain="account" status={status} />
              <Badge variant="tone" tone={gstVerified ? "ok" : "warn"}>
                {gstVerified ? "GST Verified" : "GST Pending"}
              </Badge>
              <span className="text-12 text-[var(--muted)]">
                {docCount} KYC doc(s) · {warehouseCount} pickup warehouse(s)
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="xs" variant="secondary">
                <Link href="/supplier/onboarding">
                  <ClipboardCheck size={13} /> KYC &amp; Documents
                </Link>
              </Button>
              <Button asChild size="xs" variant="secondary">
                <Link href="/supplier/warehouse">
                  <Warehouse size={13} /> Warehouses
                </Link>
              </Button>
            </div>
          </motion.div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Editable Firm & Bank Details */}
            <Card className="bg-[var(--surface)] p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                    Business &amp; Payout Details
                  </h2>
                  <p className="mt-0.5 flex items-center gap-1.5 text-12 text-[var(--muted)]">
                    <ShieldCheck size={14} className="text-[var(--sig-ok-fg)]" />
                    {last4
                      ? `Linked Bank Ending ••••${last4} (AES-256-GCM)`
                      : "No payout bank account linked yet"}
                  </p>
                </div>
                {!editing && (
                  <Button
                    type="button"
                    size="xs"
                    variant="secondary"
                    onClick={() => setEditing(true)}
                  >
                    <Edit3 size={12} /> Edit Profile
                  </Button>
                )}
              </div>

              <form onSubmit={handleSave} className="space-y-4">
                <div>
                  <Label required htmlFor="sp-firm">Firm / Factory Name</Label>
                  <Input
                    id="sp-firm"
                    disabled={!editing}
                    value={form.firmName}
                    onChange={(e) => setForm({ ...form, firmName: e.target.value })}
                    placeholder="Firm Name"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label required htmlFor="sp-owner">Authorized Owner Name</Label>
                    <Input
                      id="sp-owner"
                      disabled={!editing}
                      value={form.ownerName}
                      onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                      placeholder="Owner Name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="sp-type">Business Type</Label>
                    <Input
                      id="sp-type"
                      disabled={!editing}
                      value={form.businessType}
                      onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                      placeholder="Manufacturer / Wholesaler"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="sp-web">Website (Optional)</Label>
                  <Input
                    id="sp-web"
                    disabled={!editing}
                    value={form.website}
                    onChange={(e) => setForm({ ...form, website: e.target.value })}
                    placeholder="https://example.in"
                  />
                </div>

                <div className="border-t border-[var(--border-soft)] pt-4 space-y-3">
                  <div className="text-12 font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Encrypted NEFT / RTGS Bank Details
                  </div>
                  <div>
                    <Label htmlFor="sp-holder">Bank Account Holder</Label>
                    <Input
                      id="sp-holder"
                      disabled={!editing}
                      value={form.bankHolderName}
                      onChange={(e) => setForm({ ...form, bankHolderName: e.target.value })}
                      placeholder="Account Holder Name"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="sp-bank">Bank Name</Label>
                      <Input
                        id="sp-bank"
                        disabled={!editing}
                        value={form.bankName}
                        onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                        placeholder="Bank Name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="sp-ifsc">IFSC Code</Label>
                      <Input
                        id="sp-ifsc"
                        disabled={!editing}
                        value={form.bankIfsc}
                        onChange={(e) =>
                          setForm({ ...form, bankIfsc: e.target.value.toUpperCase() })
                        }
                        placeholder="HDFC0001234"
                        className="font-mono uppercase"
                      />
                    </div>
                  </div>
                  {editing && (
                    <div>
                      <Label htmlFor="sp-acct">
                        {last4
                          ? `Replace Account Number (Keep blank for ••••${last4})`
                          : "Bank Account Number"}
                      </Label>
                      <Input
                        id="sp-acct"
                        value={form.bankAccountNumber}
                        onChange={(e) =>
                          setForm({ ...form, bankAccountNumber: e.target.value })
                        }
                        placeholder="Enter new account number"
                        className="font-mono"
                      />
                    </div>
                  )}
                </div>

                {editing && (
                  <div className="flex items-center gap-2 pt-2">
                    <Button type="submit" variant="primary" loading={saving}>
                      <CheckCircle2 size={15} /> Save Changes
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={saving}
                      onClick={() => {
                        if (initialForm) setForm(initialForm);
                        setEditing(false);
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                )}
              </form>
            </Card>

            {/* Read-Only Tax Identity + Security Sessions */}
            <div className="space-y-6">
              <Card className="space-y-3 bg-[var(--surface)] p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                    Tax &amp; Compliance Identity
                  </h2>
                  <span className="inline-flex items-center gap-1 text-11 text-[var(--muted)]">
                    <Lock size={12} /> KYC Locked
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 text-13">
                  <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)] p-3.5">
                    <div className="text-11 text-[var(--muted)]">GSTIN</div>
                    <div className="mt-1 font-mono font-semibold text-[var(--ink)]">
                      {gstNumber || "PENDING"}
                    </div>
                  </div>
                  <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)] p-3.5">
                    <div className="text-11 text-[var(--muted)]">PAN</div>
                    <div className="mt-1 font-mono font-semibold text-[var(--ink)]">
                      {panNumber || "PENDING"}
                    </div>
                  </div>
                </div>
                <div className="pt-1">
                  <Button asChild size="sm" variant="secondary">
                    <Link href="/forgot-password">
                      <KeyRound size={14} /> Reset / Change Password
                    </Link>
                  </Button>
                </div>
              </Card>

              <Card className="space-y-4 bg-[var(--surface)] p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                    <Shield className="h-4 w-4 text-[var(--accent)]" /> Active Sessions ({sessions.length})
                  </h2>
                  <Button
                    size="xs"
                    variant="danger"
                    onClick={() => setConfirmLogoutAll(true)}
                  >
                    <LogOut size={12} /> Sign Out All Devices
                  </Button>
                </div>
                <div className="space-y-2.5">
                  {sessions.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)] p-3.5 text-12"
                    >
                      <div className="truncate font-semibold text-[var(--ink)]">
                        {s.userAgent || "Browser Session"}
                      </div>
                      <div className="mt-1 font-mono text-[var(--muted)]">
                        IP: {s.ipAddress || "Unknown"} · Last active {formatDate(s.lastUsedAt)}
                      </div>
                    </div>
                  ))}
                  {sessions.length === 0 && (
                    <p className="text-13 text-[var(--muted)]">No active sessions recorded.</p>
                  )}
                </div>
              </Card>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmLogoutAll}
        onOpenChange={setConfirmLogoutAll}
        title="Sign Out All Devices"
        description="This will revoke all active sessions across every browser and device. You will need to sign in again."
        confirmLabel="Sign Out Everywhere"
        confirmVariant="danger"
        loading={signingOutAll}
        onConfirm={handleLogoutAll}
      />
    </SupplierShell>
  );
}
