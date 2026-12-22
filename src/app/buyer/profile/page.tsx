"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Shield,
  LogOut,
  Edit3,
  CheckCircle2,
  KeyRound,
  RotateCcw,
} from "lucide-react";
import { BuyerShell } from "@/components/buyer/buyer-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "@/components/ui/toast";
import { EASE_EXPO } from "@/lib/motion";
import { formatDate } from "@/lib/utils";

interface SessionItem {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  lastUsedAt: string;
}

interface ProfileForm {
  firmName: string;
  ownerName: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pincode: string;
  gstNumber: string;
  gstVerificationStatus: string;
}

export default function BuyerProfilePage() {
  const router = useRouter();
  const [form, setForm] = useState<ProfileForm>({
    firmName: "",
    ownerName: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    pincode: "",
    gstNumber: "",
    gstVerificationStatus: "UNVERIFIED",
  });
  const [initialForm, setInitialForm] = useState<ProfileForm | null>(null);
  const [accountMeta, setAccountMeta] = useState<{
    email: string;
    mobile: string;
    emailVerified: boolean;
    mobileVerified: boolean;
  } | null>(null);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [signingOutAll, setSigningOutAll] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const [bRes, sRes] = await Promise.all([
        fetch("/api/buyer/account", { cache: "no-store" }),
        fetch("/api/auth/sessions", { cache: "no-store" }),
      ]);
      if (bRes.status === 401) {
        router.push("/login?next=/buyer/profile");
        return;
      }
      if (!bRes.ok) {
        setLoadError(true);
        return;
      }
      const bData = await bRes.json();
      const sData = sRes.ok ? await sRes.json() : null;

      if (bData?.buyer) {
        const b = bData.buyer;
        const loaded: ProfileForm = {
          firmName: b.firmName || "",
          ownerName: b.ownerName || "",
          addressLine1: b.addressLine1 || "",
          addressLine2: b.addressLine2 || "",
          city: b.city || "",
          state: b.state || "",
          pincode: b.pincode || "",
          gstNumber: b.gstNumber || "",
          gstVerificationStatus: b.gstVerificationStatus || "UNVERIFIED",
        };
        setForm(loaded);
        setInitialForm(loaded);
        if (b.user) {
          setAccountMeta({
            email: b.user.email || "",
            mobile: b.user.mobile || "",
            emailVerified: Boolean(b.user.emailVerified),
            mobileVerified: Boolean(b.user.mobileVerified),
          });
        }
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

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (form.ownerName.trim().length < 2) {
      toast.error("Invalid name", "Proprietor / Director name must be at least 2 characters.");
      return;
    }
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      toast.error("Invalid PIN code", "Enter a valid 6-digit PIN code.");
      return;
    }
    if (form.gstNumber && form.gstNumber.trim().length !== 15) {
      toast.error("Invalid GSTIN", "GSTIN must be 15 characters or left blank.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/buyer/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerName: form.ownerName.trim(),
          addressLine1: form.addressLine1.trim(),
          addressLine2: form.addressLine2.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: form.pincode.trim(),
          gstNumber: form.gstNumber.trim().toUpperCase(),
        }),
      });
      if (res.ok) {
        toast.success("Profile Updated", "Firm details and delivery address saved.");
        setEditing(false);
        await loadProfile();
      } else {
        const d = await res.json().catch(() => ({}));
        toast.error("Failed to save", d.error || "Check GSTIN (15 chars) & PIN code format.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function signOutAllDevices() {
    setSigningOutAll(true);
    try {
      await fetch("/api/auth/logout-all", { method: "POST" });
      window.location.href = "/login";
    } finally {
      setSigningOutAll(false);
    }
  }

  return (
    <BuyerShell activeKey="profile">
      <PageHeader
        title="Firm Profile & Active Sessions"
        description="Manage delivery address, GSTIN status, verified contacts, and security sessions."
      />

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-96 rounded-[18px]" />
          <Skeleton className="h-96 rounded-[18px]" />
        </div>
      ) : loadError ? (
        <EmptyState
          icon={RotateCcw}
          title="Could not load profile"
          description="There was a temporary issue loading your buyer profile."
          action={
            <Button variant="primary" onClick={loadProfile}>
              Retry
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Trade Details & Address */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_EXPO }}
          >
            <Card className="bg-[var(--surface)] p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                    Trade &amp; Delivery Details
                  </h2>
                  <p className="text-12 text-[var(--muted)]">{form.firmName}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge domain="gst" status={form.gstVerificationStatus} />
                  {!editing && (
                    <Button
                      type="button"
                      size="xs"
                      variant="secondary"
                      onClick={() => setEditing(true)}
                    >
                      <Edit3 size={12} /> Edit
                    </Button>
                  )}
                </div>
              </div>

              <form onSubmit={saveProfile} className="space-y-4">
                <div>
                  <Label htmlFor="prof-owner">Proprietor / Director Name</Label>
                  <Input
                    id="prof-owner"
                    disabled={!editing}
                    value={form.ownerName}
                    onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                    placeholder="Proprietor / Director Name"
                  />
                </div>
                <div>
                  <Label htmlFor="prof-gst">15-Digit GSTIN</Label>
                  <Input
                    id="prof-gst"
                    disabled={!editing}
                    value={form.gstNumber}
                    onChange={(e) =>
                      setForm({ ...form, gstNumber: e.target.value.toUpperCase() })
                    }
                    maxLength={15}
                    placeholder="06AAAAA0000A1Z5"
                    className="font-mono uppercase"
                  />
                </div>
                <div>
                  <Label htmlFor="prof-addr1">Street / Godown Address</Label>
                  <Input
                    id="prof-addr1"
                    disabled={!editing}
                    value={form.addressLine1}
                    onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
                    placeholder="Address Line 1"
                  />
                </div>
                <div>
                  <Label htmlFor="prof-addr2">Landmark / Area (Optional)</Label>
                  <Input
                    id="prof-addr2"
                    disabled={!editing}
                    value={form.addressLine2}
                    onChange={(e) => setForm({ ...form, addressLine2: e.target.value })}
                    placeholder="Address Line 2"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <Label htmlFor="prof-city">City</Label>
                    <Input
                      id="prof-city"
                      disabled={!editing}
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      placeholder="City"
                    />
                  </div>
                  <div>
                    <Label htmlFor="prof-state">State</Label>
                    <Input
                      id="prof-state"
                      disabled={!editing}
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                      placeholder="State"
                    />
                  </div>
                  <div>
                    <Label htmlFor="prof-pin">PIN Code</Label>
                    <Input
                      id="prof-pin"
                      disabled={!editing}
                      value={form.pincode}
                      maxLength={6}
                      onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                      placeholder="135001"
                      className="font-mono"
                    />
                  </div>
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
          </motion.div>

          {/* Verified Contact + Security & Sessions */}
          <div className="space-y-6">
            {accountMeta && (
              <Card className="space-y-3 bg-[var(--surface)] p-6">
                <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                  Verified Login Credentials
                </h2>
                <div className="flex items-center justify-between rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-3 text-13">
                  <div>
                    <div className="text-11 text-[var(--muted)]">Trade Email</div>
                    <div className="font-medium text-[var(--ink)]">{accountMeta.email}</div>
                  </div>
                  {accountMeta.emailVerified ? (
                    <Badge variant="tone" tone="ok">Verified</Badge>
                  ) : (
                    <Link href="/verify-email" className="text-12 font-semibold text-[var(--accent)] hover:underline">
                      Verify Email
                    </Link>
                  )}
                </div>
                <div className="flex items-center justify-between rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-3 text-13">
                  <div>
                    <div className="text-11 text-[var(--muted)]">Mobile Number</div>
                    <div className="font-mono font-medium text-[var(--ink)]">{accountMeta.mobile}</div>
                  </div>
                  {accountMeta.mobileVerified ? (
                    <Badge variant="tone" tone="ok">Verified</Badge>
                  ) : (
                    <Link href="/verify-mobile" className="text-12 font-semibold text-[var(--accent)] hover:underline">
                      Verify Mobile
                    </Link>
                  )}
                </div>
                <div className="pt-1">
                  <Button asChild size="sm" variant="secondary">
                    <Link href="/forgot-password">
                      <KeyRound size={14} /> Reset / Change Password
                    </Link>
                  </Button>
                </div>
              </Card>
            )}

            <Card className="space-y-4 bg-[var(--surface)] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                  <Shield className="h-4 w-4 text-[var(--accent)]" /> Active Sessions ({sessions.length})
                </h2>
                <Button
                  size="xs"
                  variant="danger"
                  loading={signingOutAll}
                  onClick={signOutAllDevices}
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
      )}
    </BuyerShell>
  );
}
