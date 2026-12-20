"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthPageLayout } from "@/components/auth/auth-page-layout";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";

const SUPPLIER_POINTS = [
  {
    title: "Zero marketing overhead",
    body: "List box/carton SKUs at your ex-GST factory price; Dropply handles slab pricing & buyers.",
  },
  {
    title: "Blind Shiprocket dropshipping",
    body: "Pickup directly from your Yamunanagar/Jagadhri warehouse with one-click AWB labels.",
  },
  {
    title: "Automated settlement ledger",
    body: "Automatic delivery credits on Shiprocket confirmation and transparent bank payouts.",
  },
];

export default function SupplierRegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    firmName: "",
    ownerName: "",
    businessType: "MANUFACTURER",
    email: "",
    mobile: "",
    password: "",
    gstNumber: "",
    panNumber: "",
    bankHolderName: "",
    bankAccountNumber: "",
    bankIfsc: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/supplier/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Supplier registration failed";
        setError(msg);
        toast.error("Onboarding failed", msg);
        return;
      }
      toast.success("Application submitted", "Verify your OTP to continue.");
      router.push("/verify-otp");
    } catch {
      setError("Network error during registration.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthPageLayout
      heading="Sell pan-India directly from your factory floor."
      points={SUPPLIER_POINTS}
      maxWidthClass="max-w-[540px]"
    >
      <div>
        <p className="font-mono text-12 uppercase tracking-[0.14em] text-mx-red">
          SUPPLIER ONBOARDING
        </p>
        <h1 className="mt-2 font-display text-[28px] font-semibold tracking-tight text-mx-black">
          Factory &amp; Stockist Application
        </h1>
        <p className="mt-1 text-14 text-[var(--muted)]">
          Bank numbers are encrypted at rest with AES-256-GCM before storage.
        </p>

        <form onSubmit={onSubmit} className="mt-6 grid gap-3.5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Factory / Firm Name" name="firmName" required>
              <Input
                required
                placeholder="e.g. Jagadhri Brass & Hardware Works"
                value={form.firmName}
                onChange={(e) => setForm({ ...form, firmName: e.target.value })}
              />
            </Field>
          </div>

          <Field label="Owner / Director Name" name="ownerName" required>
            <Input
              required
              value={form.ownerName}
              onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
            />
          </Field>

          <Field label="Business Type" name="businessType" required>
            <Select
              value={form.businessType}
              onChange={(e) => setForm({ ...form, businessType: e.target.value })}
            >
              <option value="MANUFACTURER">Manufacturer</option>
              <option value="WHOLESALER">Wholesaler</option>
              <option value="DISTRIBUTOR">Distributor</option>
            </Select>
          </Field>

          <Field label="Email" name="email" required>
            <Input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </Field>

          <Field label="10-digit Mobile" name="mobile" required>
            <Input
              required
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
            />
          </Field>

          <Field label="15-char GSTIN" name="gstNumber" required>
            <Input
              required
              className="font-mono"
              value={form.gstNumber}
              onChange={(e) =>
                setForm({ ...form, gstNumber: e.target.value.toUpperCase() })
              }
            />
          </Field>

          <Field label="10-char PAN" name="panNumber" required>
            <Input
              required
              className="font-mono"
              value={form.panNumber}
              onChange={(e) =>
                setForm({ ...form, panNumber: e.target.value.toUpperCase() })
              }
            />
          </Field>

          <div className="sm:col-span-2">
            <Field label="Bank Account Holder Name" name="bankHolderName" required>
              <Input
                required
                value={form.bankHolderName}
                onChange={(e) =>
                  setForm({ ...form, bankHolderName: e.target.value })
                }
              />
            </Field>
          </div>

          <Field label="Bank Account Number" name="bankAccountNumber" required>
            <Input
              required
              className="font-mono"
              value={form.bankAccountNumber}
              onChange={(e) =>
                setForm({ ...form, bankAccountNumber: e.target.value })
              }
            />
          </Field>

          <Field label="IFSC Code" name="bankIfsc" required>
            <Input
              required
              className="font-mono"
              placeholder="HDFC0001234"
              value={form.bankIfsc}
              onChange={(e) =>
                setForm({ ...form, bankIfsc: e.target.value.toUpperCase() })
              }
            />
          </Field>

          <div className="sm:col-span-2">
            <Field label="Password (min 8 chars)" name="password" required>
              <Input
                required
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </Field>
          </div>

          {error && (
            <div
              data-tone="danger"
              className="rounded-sm border border-[var(--tone-bd)] bg-[var(--tone-bg)] px-3 py-2 text-xs font-medium text-[var(--tone-fg)] sm:col-span-2"
            >
              {error}
            </div>
          )}

          <div className="pt-2 sm:col-span-2">
            <Button
              type="submit"
              variant="solid"
              size="lg"
              block
              loading={loading}
              className="font-semibold"
            >
              Submit Supplier KYC Application
            </Button>
          </div>
        </form>

        <p className="mt-6 text-center text-xs text-[var(--muted)]">
          Already onboarded?{" "}
          <Link href="/login" className="font-semibold text-mx-red hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </AuthPageLayout>
  );
}
