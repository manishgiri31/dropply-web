"use client";

import { useEffect, useState } from "react";
import { UploadCloud, FileCheck2 } from "lucide-react";
import { BuyerShell } from "@/components/buyer/buyer-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";

interface BuyerDoc {
  id: string;
  documentType: string;
  fileName: string;
  uploadedAt: string;
}

const DOC_TYPES = [
  "GST_CERTIFICATE",
  "PAN_CARD",
  "BUSINESS_REGISTRATION",
  "SHOP_IMAGE",
] as const;

export default function BuyerDocumentsPage() {
  const [docs, setDocs] = useState<BuyerDoc[]>([]);

  async function loadDocs() {
    const res = await fetch("/api/buyer/documents");
    if (res.ok) {
      const data = await res.json();
      setDocs(data.documents || []);
    }
  }

  useEffect(() => {
    loadDocs();
  }, []);

  async function uploadDoc(documentType: (typeof DOC_TYPES)[number], file: File) {
    const presign = await fetch("/api/uploads/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        folder: "buyer-kyc",
        fileName: file.name,
        contentType: file.type,
      }),
    }).then((r) => r.json());

    let key = `local/kyc/${Date.now()}_${file.name}`;
    let fileUrl = key;
    if (presign.uploadUrl) {
      await fetch(presign.uploadUrl, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type },
      });
      key = presign.key;
      fileUrl = presign.publicUrl || presign.key;
    }

    const saveRes = await fetch("/api/buyer/documents", {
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

    if (saveRes.ok) {
      toast.success("KYC Uploaded", `${documentType} saved securely.`);
      loadDocs();
    } else {
      toast.error("Upload failed", "Try again.");
    }
  }

  return (
    <BuyerShell activeKey="documents">
      <PageHeader
        title="Business KYC Documents"
        description="Upload GST certificate and PAN proof to unlock GSTIN printing on tax invoices."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {DOC_TYPES.map((dt) => {
          const existing = docs.find((d) => d.documentType === dt);
          return (
            <Card key={dt} className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-neutral-900">
                  {dt.replace(/_/g, " ")}
                </span>
                {existing && <FileCheck2 className="h-4 w-4 text-emerald-600" />}
              </div>
              {existing ? (
                <p className="text-xs text-neutral-600">
                  Uploaded: {existing.fileName} ({formatDate(existing.uploadedAt)})
                </p>
              ) : (
                <p className="text-xs text-neutral-400">Not uploaded yet</p>
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-50">
                <UploadCloud className="h-3.5 w-3.5" />
                <span>{existing ? "Replace File" : "Upload Document"}</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadDoc(dt, f);
                  }}
                />
              </label>
            </Card>
          );
        })}
      </div>
    </BuyerShell>
  );
}
