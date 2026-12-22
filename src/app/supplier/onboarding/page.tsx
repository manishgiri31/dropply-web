"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  FileCheck2,
  Landmark,
  RotateCcw,
  ShieldCheck,
  UploadCloud,
  Warehouse,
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
import { EASE_EXPO, SPRING_SNAPPY } from "@/lib/motion";

const SEGMENTS = [
  "Architectural Hardware (8302)",
  "Screws & Fasteners (7318)",
  "Plywood & Laminates (4412)",
  "PVC Sanitaryware (3922)",
  "Taps, Valves & Plumbing (8481)",
];

const DOC_TYPES = [
  "GST_CERTIFICATE",
  "PAN_CARD",
  "CANCELLED_CHEQUE",
  "ADDRESS_PROOF",
] as const;

const STEPS = [
  { num: 1, label: "Business & HSN", icon: Building2 },
  { num: 2, label: "Bank Payouts", icon: Landmark },
  { num: 3, label: "KYC Documents", icon: FileCheck2 },
  { num: 4, label: "Final Review", icon: ShieldCheck },
] as const;

interface UploadedDoc {
  id: string;
  documentType: string;
  fileName: string;
  fileSize: number;
  uploadedAt: string;
}

export default function SupplierOnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null);

  const [supplierStatus, setSupplierStatus] = useState("PENDING");
  const [bankLast4, setBankLast4] = useState<string | null>(null);
  const [documents, setDocuments] = useState<UploadedDoc[]>([]);

  const [profile, setProfile] = useState({
    firmName: "",
    ownerName: "",
    businessType: "Manufacturer",
    bankName: "",
    bankHolderName: "",
    bankIfsc: "",
    bankAccountNumber: "",
    materialSegments: [] as string[],
  });

  const loadSupplier = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await fetch("/api/supplier/profile", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login?next=/supplier/onboarding");
        return;
      }
      if (!res.ok) {
        setLoadError(true);
        return;
      }
      const d = await res.json();
      if (d?.supplier) {
        setSupplierStatus(d.supplier.status || "PENDING");
        setBankLast4(d.supplier.bankAccountLast4 || null);
        setDocuments(d.supplier.documents || []);
        setProfile((p) => ({
          ...p,
          firmName: d.supplier.firmName || "",
          ownerName: d.supplier.ownerName || "",
          businessType: d.supplier.businessType || "Manufacturer",
          bankName: d.supplier.bankName || "",
          bankHolderName: d.supplier.bankHolderName || "",
          bankIfsc: d.supplier.bankIfsc || "",
          materialSegments: d.supplier.materialSegments || [],
        }));
      }
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadSupplier();
  }, [loadSupplier]);

  function toggleSegment(seg: string) {
    setProfile((prev) => ({
      ...prev,
      materialSegments: prev.materialSegments.includes(seg)
        ? prev.materialSegments.filter((x) => x !== seg)
        : [...prev.materialSegments, seg],
    }));
  }

  async function saveProfileStep(nextStep?: number) {
    if (profile.firmName.trim().length < 2 || profile.ownerName.trim().length < 2) {
      toast.error("Incomplete details", "Enter valid firm name and proprietor/director name.");
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        firmName: profile.firmName.trim(),
        ownerName: profile.ownerName.trim(),
        businessType: profile.businessType.trim() || "Manufacturer",
        bankName: profile.bankName.trim(),
        bankHolderName: profile.bankHolderName.trim(),
        bankIfsc: profile.bankIfsc.trim().toUpperCase(),
        materialSegments: profile.materialSegments,
      };
      if (profile.bankAccountNumber.trim().length >= 6) {
        payload.bankAccountNumber = profile.bankAccountNumber.trim();
      }

      const res = await fetch("/api/supplier/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        toast.success("Saved", "Onboarding step updated.");
        if (profile.bankAccountNumber.trim().length >= 6) {
          setBankLast4(profile.bankAccountNumber.trim().slice(-4));
          setProfile((p) => ({ ...p, bankAccountNumber: "" }));
        }
        if (nextStep) setStep(nextStep);
      } else {
        const d = await res.json().catch(() => ({}));
        toast.error("Failed", d.error || "Check details and try again.");
      }
    } catch {
      toast.error("Network error", "Could not save onboarding step.");
    } finally {
      setSaving(false);
    }
  }

  async function uploadKyc(documentType: (typeof DOC_TYPES)[number], file: File) {
    const allowed = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
    if (file.type && !allowed.includes(file.type)) {
      toast.error("Unsupported file", "Upload PDF, PNG, JPG, or WEBP files only.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File too large", "Maximum document size is 10 MB.");
      return;
    }

    setUploadingDoc(documentType);
    try {
      const presign = await fetch("/api/uploads/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          folder: "supplier-kyc",
          fileName: file.name,
          contentType: file.type || "application/pdf",
        }),
      }).then((r) => r.json());

      const key = presign.key || `local/supplier-kyc/${Date.now()}_${file.name}`;
      const fileUrl = presign.publicUrl || key;
      if (presign.uploadUrl) {
        const putRes = await fetch(presign.uploadUrl, {
          method: "PUT",
          body: file,
          headers: { "Content-Type": file.type || "application/pdf" },
        });
        if (!putRes.ok) throw new Error("Upload failed");
      }

      const res = await fetch("/api/supplier/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentType,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type || "application/pdf",
          key,
          fileUrl,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        toast.success("Document Uploaded", documentType.replace(/_/g, " "));
        if (d?.document) {
          setDocuments((prev) => [d.document, ...prev]);
        }
      } else {
        toast.error("Upload failed", "Could not register document.");
      }
    } catch {
      toast.error("Upload error", "Could not upload document. Please retry.");
    } finally {
      setUploadingDoc(null);
    }
  }

  return (
    <SupplierShell activeKey="onboarding">
      <PageHeader
        title="Supplier KYC Onboarding"
        description="Complete business registration, encrypted bank payout details, HSN categories, and KYC documents."
      />

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-20 rounded-[18px]" />
          <Skeleton className="h-80 max-w-2xl rounded-[18px]" />
        </div>
      ) : loadError ? (
        <EmptyState
          icon={RotateCcw}
          title="Could not load supplier onboarding"
          description="There was a temporary issue loading your supplier profile."
          action={
            <Button variant="primary" onClick={loadSupplier}>
              Retry
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Accurate Approval Status Banner */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-center gap-3">
              <Clock size={18} className="text-[var(--accent)]" />
              <div>
                <div className="flex items-center gap-2 text-13 font-semibold text-[var(--ink)]">
                  <span>Account Status:</span>
                  <StatusBadge domain="account" status={supplierStatus} />
                </div>
                <p className="mt-0.5 text-12 text-[var(--muted)]">
                  {supplierStatus === "ACTIVE"
                    ? "Your supplier account is approved to list box SKUs and receive sub-orders."
                    : supplierStatus === "REJECTED"
                      ? "Additional verification required. Update your business details or KYC documents below."
                      : "Pending admin verification. Complete all 4 steps and register your pickup warehouse."}
                </p>
              </div>
            </div>
            <Button asChild size="sm" variant="secondary">
              <Link href="/supplier/warehouse">
                <Warehouse size={14} /> Pickup Warehouse
              </Link>
            </Button>
          </div>

          {/* Animated Step Indicator */}
          <div className="grid max-w-3xl grid-cols-2 gap-2 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-2 sm:grid-cols-4">
            {STEPS.map((t) => {
              const Icon = t.icon;
              const active = step === t.num;
              return (
                <button
                  key={t.num}
                  type="button"
                  onClick={() => setStep(t.num)}
                  className={`relative flex items-center justify-center gap-2 rounded-[12px] px-3 py-2.5 text-12 font-semibold transition-colors ${
                    active
                      ? "text-white"
                      : "text-[var(--muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--ink)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sup-onboard-step"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-[12px] bg-[var(--accent)]"
                    />
                  )}
                  <Icon size={14} className="relative z-10 shrink-0" />
                  <span className="relative z-10">{t.label}</span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="sup-step-1"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: EASE_EXPO }}
              >
                <Card className="max-w-2xl space-y-4 bg-[var(--surface)] p-6">
                  <div>
                    <Label required htmlFor="sup-firm">Factory / Trading Firm Name</Label>
                    <Input
                      id="sup-firm"
                      value={profile.firmName}
                      onChange={(e) => setProfile({ ...profile, firmName: e.target.value })}
                      placeholder="Yamunanagar Precision Hardware Pvt. Ltd."
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label required htmlFor="sup-owner">Authorized Proprietor / Director</Label>
                      <Input
                        id="sup-owner"
                        value={profile.ownerName}
                        onChange={(e) => setProfile({ ...profile, ownerName: e.target.value })}
                        placeholder="Full name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="sup-type">Business Type</Label>
                      <Input
                        id="sup-type"
                        value={profile.businessType}
                        onChange={(e) => setProfile({ ...profile, businessType: e.target.value })}
                        placeholder="Manufacturer / Wholesaler"
                      />
                    </div>
                  </div>
                  <div>
                    <p className="mb-2 text-12 font-semibold uppercase tracking-wider text-[var(--ink-muted-80)]">
                      Building Material Verticals
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {SEGMENTS.map((seg) => {
                        const selected = profile.materialSegments.includes(seg);
                        return (
                          <button
                            key={seg}
                            type="button"
                            onClick={() => toggleSegment(seg)}
                            className={`rounded-pill border px-3.5 py-1.5 text-12 font-medium transition-colors ${
                              selected
                                ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                                : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--border-strong)]"
                            }`}
                          >
                            {seg}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex justify-end pt-2">
                    <Button onClick={() => saveProfileStep(2)} loading={saving}>
                      Save &amp; Continue <ArrowRight size={15} />
                    </Button>
                  </div>
                </Card>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="sup-step-2"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: EASE_EXPO }}
              >
                <Card className="max-w-2xl space-y-4 bg-[var(--surface)] p-6">
                  <p className="text-12 text-[var(--muted)]">
                    Bank account numbers are encrypted with AES-256-GCM before storage.
                    {bankLast4 && (
                      <span className="ml-1 font-mono font-semibold text-[var(--ink)]">
                        Saved account ending in ••••{bankLast4}.
                      </span>
                    )}
                  </p>
                  <div>
                    <Label htmlFor="sup-holder">Account Holder Name</Label>
                    <Input
                      id="sup-holder"
                      value={profile.bankHolderName}
                      onChange={(e) => setProfile({ ...profile, bankHolderName: e.target.value })}
                      placeholder="Firm or Proprietor Name"
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="sup-bank">Bank Name</Label>
                      <Input
                        id="sup-bank"
                        value={profile.bankName}
                        onChange={(e) => setProfile({ ...profile, bankName: e.target.value })}
                        placeholder="HDFC Bank"
                      />
                    </div>
                    <div>
                      <Label htmlFor="sup-ifsc">IFSC Code</Label>
                      <Input
                        id="sup-ifsc"
                        value={profile.bankIfsc}
                        onChange={(e) =>
                          setProfile({ ...profile, bankIfsc: e.target.value.toUpperCase() })
                        }
                        placeholder="HDFC0001234"
                        className="font-mono uppercase"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="sup-acct">
                      {bankLast4 ? "Replace Bank Account Number (Optional)" : "Bank Account Number"}
                    </Label>
                    <Input
                      id="sup-acct"
                      value={profile.bankAccountNumber}
                      onChange={(e) => setProfile({ ...profile, bankAccountNumber: e.target.value })}
                      placeholder={bankLast4 ? `Leave blank to keep ••••${bankLast4}` : "Enter account number"}
                      className="font-mono"
                    />
                  </div>
                  <div className="flex justify-between pt-2">
                    <Button variant="ghost" onClick={() => setStep(1)}>
                      <ArrowLeft size={15} /> Back
                    </Button>
                    <Button onClick={() => saveProfileStep(3)} loading={saving}>
                      Save Bank Details <ArrowRight size={15} />
                    </Button>
                  </div>
                </Card>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="sup-step-3"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: EASE_EXPO }}
                className="max-w-2xl space-y-4"
              >
                <p className="text-12 text-[var(--muted)]">
                  Accepted formats: PDF, PNG, JPG, WEBP (max 10 MB per document). Stored privately in R2.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  {DOC_TYPES.map((dt) => {
                    const latest = documents.find((d) => d.documentType === dt);
                    const isUploading = uploadingDoc === dt;
                    return (
                      <Card key={dt} className="space-y-3 bg-[var(--surface)] p-5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-12 font-semibold text-[var(--ink)]">
                            {dt.replace(/_/g, " ")}
                          </span>
                          {latest && (
                            <CheckCircle2 size={16} className="text-[var(--sig-ok-fg)]" />
                          )}
                        </div>
                        {latest && (
                          <div className="truncate text-12 text-[var(--muted)]">
                            {latest.fileName}
                          </div>
                        )}
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-pill border border-[var(--border-strong)] bg-[var(--surface-alt)] px-3.5 py-1.5 text-12 font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]">
                          <UploadCloud size={14} />
                          {isUploading
                            ? "Uploading..."
                            : latest
                              ? "Replace File"
                              : "Upload PDF/Image"}
                          <input
                            type="file"
                            accept=".pdf,.png,.jpg,.jpeg,.webp"
                            disabled={isUploading}
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) uploadKyc(dt, f);
                            }}
                          />
                        </label>
                      </Card>
                    );
                  })}
                </div>
                <div className="flex justify-between pt-2">
                  <Button variant="ghost" onClick={() => setStep(2)}>
                    <ArrowLeft size={15} /> Back
                  </Button>
                  <Button onClick={() => setStep(4)}>
                    Review Submission <ArrowRight size={15} />
                  </Button>
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="sup-step-4"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: EASE_EXPO }}
              >
                <Card className="max-w-2xl space-y-5 bg-[var(--surface)] p-6">
                  <div className="flex items-center gap-2.5 text-base font-semibold text-[var(--ink)]">
                    <CheckCircle2 size={20} className="text-[var(--sig-ok-fg)]" />
                    Onboarding Summary
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 text-13">
                    <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)] p-4">
                      <div className="font-semibold text-[var(--ink)]">Business Profile</div>
                      <div className="mt-1 text-[var(--muted)]">
                        {profile.firmName || "—"} ({profile.businessType})
                        <br />
                        Contact: {profile.ownerName || "—"}
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="mt-2 text-12 font-semibold text-[var(--accent)] hover:underline"
                      >
                        Edit Business Details
                      </button>
                    </div>
                    <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)] p-4">
                      <div className="font-semibold text-[var(--ink)]">Bank &amp; KYC</div>
                      <div className="mt-1 text-[var(--muted)]">
                        Bank: {profile.bankName || "Not set"}{" "}
                        {bankLast4 ? `(••••${bankLast4})` : ""}
                        <br />
                        Documents uploaded: {documents.length}
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="mt-2 text-12 font-semibold text-[var(--accent)] hover:underline"
                      >
                        Manage Documents
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                    <Button variant="ghost" onClick={() => setStep(3)}>
                      <ArrowLeft size={15} /> Back
                    </Button>
                    <Button asChild variant="primary">
                      <Link href="/supplier/warehouse">
                        <Warehouse size={15} /> Set Pickup Warehouse
                      </Link>
                    </Button>
                  </div>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </SupplierShell>
  );
}
