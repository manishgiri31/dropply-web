"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { QrCode, UploadCloud } from "lucide-react";
import { BuyerShell } from "@/components/buyer/buyer-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/utils";

export default function PayUpiPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [qrUrl, setQrUrl] = useState("");
  const [upiVpa, setUpiVpa] = useState("");
  const [amount, setAmount] = useState(0);
  const [orderNumber, setOrderNumber] = useState("");
  const [form, setForm] = useState({
    utrNumber: "",
    payerName: "",
    payerEmail: "",
    payerPhone: "",
    screenshotUrl: "",
    screenshotKey: "",
    notes: "",
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`/api/orders/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(async (d) => {
        if (!d?.order) return;
        const amt = d.order.amountDue > 0 ? d.order.amountDue : d.order.grandTotal;
        setAmount(amt);
        setOrderNumber(d.order.orderNumber);
        setForm((prev) => ({
          ...prev,
          payerName: d.order.shippingName || "",
          payerPhone: d.order.shippingPhone || "",
        }));
        const qrRes = await fetch(
          `/api/payments/upi/qr?amount=${amt}&orderNumber=${encodeURIComponent(d.order.orderNumber)}`
        ).then((r) => r.json());
        setQrUrl(qrRes.qrDataUrl || "");
        setUpiVpa(qrRes.upiVpa || "");
      });
  }, [id]);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const presign = await fetch("/api/uploads/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        folder: `payments/${id}`,
        fileName: file.name,
        contentType: file.type,
      }),
    }).then((r) => r.json());

    if (presign.uploadUrl) {
      await fetch(presign.uploadUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
      setForm((prev) => ({
        ...prev,
        screenshotKey: presign.key,
        screenshotUrl: presign.publicUrl || presign.key,
      }));
      toast.success("Screenshot uploaded", file.name);
    } else {
      setForm((prev) => ({
        ...prev,
        screenshotKey: `local/${id}/${file.name}`,
        screenshotUrl: `/uploads/${id}/${file.name}`,
      }));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch(`/api/payments/upi/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Submission failed", data.error || "Check UTR details");
        return;
      }
      toast.success("UTR Proof Submitted", "Admin desk will verify shortly.");
      router.push(`/buyer/orders/${id}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <BuyerShell activeKey="orders">
      <PageHeader
        title={`UPI Settlement · ${orderNumber}`}
        description={`Pay ${formatCurrency(amount)} via UPI and upload your UTR receipt for instant admin reconciliation.`}
      />
      <div className="grid gap-6 md:grid-cols-[320px_1fr]">
        <Card className="p-6 text-center space-y-3">
          <div className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-700">
            <QrCode className="h-4 w-4" /> Scan Official QR
          </div>
          {qrUrl && <img src={qrUrl} alt="Dropply UPI QR" className="mx-auto rounded border p-2" />}
          <div className="font-mono text-xs text-neutral-700">{upiVpa}</div>
          <div className="font-mono text-lg font-bold text-neutral-900">{formatCurrency(amount)}</div>
        </Card>

        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              required
              placeholder="12-digit UTR / UPI Reference Number"
              value={form.utrNumber}
              onChange={(e) => setForm({ ...form, utrNumber: e.target.value })}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Payer Name"
                value={form.payerName}
                onChange={(e) => setForm({ ...form, payerName: e.target.value })}
                className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
              />
              <input
                required
                type="email"
                placeholder="Payer Email"
                value={form.payerEmail}
                onChange={(e) => setForm({ ...form, payerEmail: e.target.value })}
                className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>
            <input
              required
              placeholder="Payer Phone"
              value={form.payerPhone}
              onChange={(e) => setForm({ ...form, payerPhone: e.target.value })}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-neutral-300 p-4 text-xs text-neutral-600 hover:bg-neutral-50">
              <UploadCloud className="h-4 w-4" />
              <span>{form.screenshotKey ? `Uploaded: ${form.screenshotKey}` : "Upload Payment Screenshot (PNG/JPG)"}</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
            </label>
            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Submitting UTR..." : "Submit Payment Proof"}
            </Button>
          </form>
        </Card>
      </div>
    </BuyerShell>
  );
}
