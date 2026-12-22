"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck2,
  LifeBuoy,
  RotateCcw,
  ShieldCheck,
  UploadCloud,
  UserCog,
} from "lucide-react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { RevealSection } from "@/components/motion/creative-effects";
import { toast } from "@/components/ui/toast";
import { EASE_EXPO } from "@/lib/motion";
import { formatDate } from "@/lib/utils";

const DOCUMENT_SLOTS = [
  { type: "GST_CERTIFICATE", label: "GST Registration Certificate", required: true },
  { type: "PAN_CARD", label: "Business / Proprietor PAN Card", required: true },
  { type: "CANCELLED_CHEQUE", label: "Cancelled Bank Cheque", required: true },
  { type: "ADDRESS_PROOF", label: "Factory / Warehouse Address Proof", required: true },
  { type: "BUSINESS_REGISTRATION", label: "Incorporation / Shop Act Certificate", required: false },
  { type: "BANK_STATEMENT", label: "Recent Bank Statement", required: false },
] as const;

interface SupplierDocRow {
  id: string;
  documentType: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  uploadedAt: string;
}

interface ComplianceProfile {
  supplierCode: string;
  firmName: string;
  status: string;
  gstNumber: string;
  gstVerified: boolean;
  panNumber: string;
  bankName: string | null;
  bankAccountLast4: string | null;
  documents: SupplierDocRow[];
}

function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function SupplierDocumentsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ComplianceProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [uploadingType, setUploadingType] = useState<string | null>(null);

  const loadCompliance = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await fetch("/api/supplier/profile", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login?next=/supplier/documents");
        return;
      }
      if (!res.ok) {
        setLoadError(true);
        return;
      }
      const d = await res.json();
      setProfile(d?.supplier || null);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadCompliance();
  }, [loadCompliance]);

  async function handleUpload(documentType: string, file: File) {
    const allowed = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
    if (file.type && !allowed.includes(file.type)) {
      toast.error("Unsupported file", "Upload PDF, PNG, JPG, or WEBP files only.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File too large", "Maximum document size is 10 MB.");
      return;
    }
    if (uploadingType) return;

    setUploadingType(documentType);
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
      if (!res.ok) {
        toast.error("Save failed", "Could not register uploaded document.");
        return;
      }

      toast.success("Document Submitted", `${documentType.replace(/_/g, " ")} saved for review.`);
      await loadCompliance();
    } catch {
      toast.error("Upload failed", "Could not upload document. Please retry.");
    } finally {
      setUploadingType(null);
    }
  }

  const docs = profile?.documents || [];
  const submittedTypesCount = useMemo(
    () => new Set(docs.map((d) => d.documentType)).size,
    [docs]
  );

  return (
    <SupplierShell activeKey="documents">
      <PageHeader
        title="Documents & Compliance Centre"
        description="Review your business verification state, tax identity, and private R2 KYC document submissions."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="secondary">
              <Link href="/supplier/onboarding">
                <ClipboardCheck size={14} /> Onboarding Wizard
              </Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link href="/supplier/profile">
                <UserCog size={14} /> Bank &amp; Profile
              </Link>
            </Button>
          </div>
        }
      />

      {loading ? (
        <div className="space-y-6">
          <Skeleton className="h-32 rounded-[18px]" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-36 rounded-[18px]" />
            ))}
          </div>
        </div>
      ) : loadError || !profile ? (
        <EmptyState
          icon={RotateCcw}
          title="Could not load compliance records"
          description="There was a temporary issue loading your supplier verification and document records."
          action={
            <Button variant="primary" onClick={loadCompliance}>
              Retry
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Overall Compliance Summary */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: EASE_EXPO }}
            className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-6"
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <div className="text-11 font-medium uppercase tracking-wider text-[var(--muted)]">
                  Account Approval
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <StatusBadge domain="account" status={profile.status} />
                </div>
                <p className="mt-1.5 text-12 text-[var(--muted)]">
                  {profile.status === "ACTIVE"
                    ? "Verified supplier account"
                    : "Reviewed by Dropply admin"}
                </p>
              </div>

              <div>
                <div className="text-11 font-medium uppercase tracking-wider text-[var(--muted)]">
                  GSTIN Status
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className="font-mono text-13 font-semibold text-[var(--ink)]">
                    {profile.gstNumber || "PENDING"}
                  </span>
                  <Badge variant="tone" tone={profile.gstVerified ? "ok" : "warn"}>
                    {profile.gstVerified ? "Verified" : "Pending"}
                  </Badge>
                </div>
              </div>

              <div>
                <div className="text-11 font-medium uppercase tracking-wider text-[var(--muted)]">
                  PAN &amp; Payout Bank
                </div>
                <div className="mt-2 font-mono text-13 font-semibold text-[var(--ink)]">
                  PAN: {profile.panNumber || "PENDING"}
                </div>
                <div className="mt-1 text-12 text-[var(--muted)]">
                  {profile.bankAccountLast4
                    ? `${profile.bankName || "Bank"} ••••${profile.bankAccountLast4}`
                    : "Bank not linked"}
                </div>
              </div>

              <div>
                <div className="text-11 font-medium uppercase tracking-wider text-[var(--muted)]">
                  Submitted Documents
                </div>
                <div className="tnum mt-2 font-mono text-xl font-semibold text-[var(--ink)]">
                  {submittedTypesCount} / {DOCUMENT_SLOTS.length} types
                </div>
                <div className="mt-1 text-12 text-[var(--muted)]">
                  {docs.length} total file(s) uploaded
                </div>
              </div>
            </div>
          </motion.div>

          {/* Document Slots */}
          <RevealSection>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                KYC Document Checklist (PDF, PNG, JPG, WEBP · Max 10 MB)
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {DOCUMENT_SLOTS.map((slot) => {
                const latest = docs.find((d) => d.documentType === slot.type);
                const isUploading = uploadingType === slot.type;
                const isApproved = profile.status === "ACTIVE";

                return (
                  <Card key={slot.type} className="flex flex-col justify-between bg-[var(--surface)] p-5">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-14 font-semibold text-[var(--ink)]">
                          {slot.label}
                        </span>
                        {latest ? (
                          <Badge variant="tone" tone={isApproved ? "ok" : "info"}>
                            {isApproved ? (
                              <span className="inline-flex items-center gap-1">
                                <CheckCircle2 size={11} /> Submitted
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1">
                                <Clock size={11} /> Pending Review
                              </span>
                            )}
                          </Badge>
                        ) : (
                          <Badge variant="tone" tone={slot.required ? "warn" : "neutral"}>
                            {slot.required ? "Required" : "Optional"}
                          </Badge>
                        )}
                      </div>

                      {latest ? (
                        <div className="mt-3 rounded-[10px] bg-[var(--surface-alt)] p-3 text-12">
                          <div className="truncate font-medium text-[var(--ink)]">
                            {latest.fileName}
                          </div>
                          <div className="mt-0.5 font-mono text-11 text-[var(--muted)]">
                            {formatFileSize(latest.fileSize)} · {formatDate(latest.uploadedAt)}
                          </div>
                        </div>
                      ) : (
                        <p className="mt-3 text-12 text-[var(--muted)]">
                          No file uploaded yet. Stored privately for admin verification.
                        </p>
                      )}
                    </div>

                    <div className="mt-4 pt-2">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-pill border border-[var(--border-strong)] bg-[var(--surface-alt)] px-3.5 py-1.5 text-12 font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]">
                        <UploadCloud size={14} />
                        {isUploading
                          ? "Uploading..."
                          : latest
                            ? "Upload New Version"
                            : "Upload Document"}
                        <input
                          type="file"
                          accept=".pdf,.png,.jpg,.jpeg,.webp"
                          disabled={Boolean(uploadingType)}
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUpload(slot.type, f);
                            e.currentTarget.value = "";
                          }}
                        />
                      </label>
                    </div>
                  </Card>
                );
              })}
            </div>
          </RevealSection>

          {/* Submission History */}
          {docs.length > 0 && (
            <RevealSection delay={0.05}>
              <Card className="bg-[var(--surface)] p-5">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <h2 className="flex items-center gap-2 text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                    <FileCheck2 size={16} className="text-[var(--accent)]" />
                    Submission History ({docs.length})
                  </h2>
                  <span className="inline-flex items-center gap-1 text-11 text-[var(--muted)]">
                    <ShieldCheck size={13} /> Private R2 Storage
                  </span>
                </div>
                <div className="mt-3 divide-y divide-[var(--border-soft)]">
                  {docs.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-13"
                    >
                      <div>
                        <span className="font-mono text-12 font-semibold text-[var(--ink)]">
                          {doc.documentType.replace(/_/g, " ")}
                        </span>
                        <span className="ml-2 text-[var(--muted)]">{doc.fileName}</span>
                      </div>
                      <div className="font-mono text-12 text-[var(--muted)]">
                        {formatFileSize(doc.fileSize)} · {formatDate(doc.uploadedAt)}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </RevealSection>
          )}

          <div className="flex items-center justify-between rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)] px-5 py-3.5 text-13">
            <span className="text-[var(--muted)]">
              Need help updating locked GSTIN or PAN records?
            </span>
            <Link
              href="/supplier/support"
              className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent)] hover:underline"
            >
              <LifeBuoy size={14} /> Contact Trade Desk
            </Link>
          </div>
        </div>
      )}
    </SupplierShell>
  );
}
