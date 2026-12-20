"use client";

import { useState, useEffect } from "react";
import { CheckCircle2, UploadCloud } from "lucide-react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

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

export default function SupplierOnboardingPage() {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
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

  useEffect(() => {
    fetch("/api/supplier/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.supplier) {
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
      });
  }, []);

  function toggleSegment(seg: string) {
    setProfile((prev) => ({
      ...prev,
      materialSegments: prev.materialSegments.includes(seg)
        ? prev.materialSegments.filter((x) => x !== seg)
        : [...prev.materialSegments, seg],
    }));
  }

  async function saveProfileStep() {
    setSaving(true);
    try {
      const res = await fetch("/api/supplier/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      if (res.ok) {
        toast.success("Saved", "Onboarding step updated.");
        setStep((s) => Math.min(4, s + 1));
      } else {
        toast.error("Failed", "Check details and try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function uploadKyc(documentType: (typeof DOC_TYPES)[number], file: File) {
    const presign = await fetch("/api/uploads/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        folder: "supplier-kyc",
        fileName: file.name,
        contentType: file.type,
      }),
    }).then((r) => r.json());

    const key = presign.key || `local/supplier-kyc/${Date.now()}_${file.name}`;
    const fileUrl = presign.publicUrl || key;
    if (presign.uploadUrl) {
      await fetch(presign.uploadUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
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
    if (res.ok) toast.success("Document Uploaded", documentType);
  }

  return (
    <SupplierShell activeKey="onboarding">
      <PageHeader
        title="Supplier KYC Onboarding Wizard"
        description="Complete business registration, bank settlement details, HSN categories, and KYC proofs."
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {[
          { num: 1, label: "1. Business & HSN Verticals" },
          { num: 2, label: "2. Encrypted Bank Payouts" },
          { num: 3, label: "3. KYC Documents" },
          { num: 4, label: "4. Final Review" },
        ].map((t) => (
          <button
            key={t.num}
            onClick={() => setStep(t.num)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              step === t.num
                ? "bg-neutral-900 text-white"
                : "border border-neutral-200 bg-white text-neutral-600"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {step === 1 && (
        <Card className="p-6 space-y-4 max-w-2xl">
          <input
            value={profile.firmName}
            onChange={(e) => setProfile({ ...profile, firmName: e.target.value })}
            placeholder="Factory / Trading Firm Name"
            className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
          <input
            value={profile.ownerName}
            onChange={(e) => setProfile({ ...profile, ownerName: e.target.value })}
            placeholder="Authorized Proprietor / Director"
            className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
          <div>
            <p className="mb-2 text-xs font-bold uppercase text-neutral-700">
              Select Building Material Verticals
            </p>
            <div className="flex flex-wrap gap-2">
              {SEGMENTS.map((seg) => (
                <button
                  key={seg}
                  type="button"
                  onClick={() => toggleSegment(seg)}
                  className={`rounded border px-3 py-1.5 text-xs ${
                    profile.materialSegments.includes(seg)
                      ? "border-[#DC2626] bg-red-50 text-[#DC2626] font-semibold"
                      : "border-neutral-200 text-neutral-600"
                  }`}
                >
                  {seg}
                </button>
              ))}
            </div>
          </div>
          <Button onClick={saveProfileStep} disabled={saving}>
            {saving ? "Saving..." : "Save & Continue"}
          </Button>
        </Card>
      )}

      {step === 2 && (
        <Card className="p-6 space-y-4 max-w-2xl">
          <p className="text-xs text-neutral-500">
            Account numbers are encrypted with AES-256-GCM before storage.
          </p>
          <input
            value={profile.bankHolderName}
            onChange={(e) => setProfile({ ...profile, bankHolderName: e.target.value })}
            placeholder="Account Holder Name"
            className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
          <input
            value={profile.bankName}
            onChange={(e) => setProfile({ ...profile, bankName: e.target.value })}
            placeholder="Bank Name"
            className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
          <input
            value={profile.bankIfsc}
            onChange={(e) => setProfile({ ...profile, bankIfsc: e.target.value.toUpperCase() })}
            placeholder="IFSC Code (e.g. HDFC0001234)"
            className="w-full rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
          />
          <input
            value={profile.bankAccountNumber}
            onChange={(e) => setProfile({ ...profile, bankAccountNumber: e.target.value })}
            placeholder="Bank Account Number"
            className="w-full rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
          />
          <Button onClick={saveProfileStep} disabled={saving}>
            {saving ? "Encrypting & Saving..." : "Save Bank Details"}
          </Button>
        </Card>
      )}

      {step === 3 && (
        <div className="grid gap-4 max-w-2xl sm:grid-cols-2">
          {DOC_TYPES.map((dt) => (
            <Card key={dt} className="p-5 space-y-3">
              <div className="font-mono text-xs font-bold text-neutral-900">
                {dt.replace(/_/g, " ")}
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded border border-neutral-300 px-3 py-1.5 text-xs hover:bg-neutral-50">
                <UploadCloud className="h-3.5 w-3.5" /> Upload PDF/Image
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadKyc(dt, f);
                  }}
                />
              </label>
            </Card>
          ))}
        </div>
      )}

      {step === 4 && (
        <Card className="p-6 max-w-xl space-y-3">
          <div className="flex items-center gap-2 text-emerald-700 font-semibold">
            <CheckCircle2 className="h-5 w-5" /> Onboarding Ready for Admin Review
          </div>
          <p className="text-sm text-neutral-600">
            Make sure you also register your Shiprocket Pickup Warehouse pincode before listing box SKUs.
          </p>
        </Card>
      )}
    </SupplierShell>
  );
}
