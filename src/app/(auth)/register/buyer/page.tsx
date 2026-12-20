"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthPageLayout } from "@/components/auth/auth-page-layout";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";

export default function BuyerRegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    firmName: "",
    ownerName: "",
    email: "",
    mobile: "",
    password: "",
    gstNumber: "",
    addressLine1: "",
    city: "",
    state: "Haryana",
    stateCode: "06",
    pincode: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/buyer/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Registration failed";
        setError(msg);
        toast.error("Registration failed", msg);
        return;
      }
      toast.success("Account created", "Please verify your Mobile or Email OTP.");
      router.push("/verify-otp");
    } catch {
      setError("Network error during registration.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthPageLayout
      heading="Source hardware & sanitaryware at factory slab rates."
      maxWidthClass="max-w-[520px]"
    >
      <div>
        <p className="font-mono text-12 uppercase tracking-[0.14em] text-mx-red">
          B2B BUYER ONBOARDING
        </p>
        <h1 className="mt-2 font-display text-[28px] font-semibold tracking-tight text-mx-black">
          Register Retail / Trade Account
        </h1>
        <p className="mt-1 text-14 text-[var(--muted)]">
          For hardware stores, plywood dealers, sanitaryware showrooms &amp; contractors.
        </p>

        <form onSubmit={onSubmit} className="mt-6 grid gap-3.5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Firm / Shop Name" name="firmName" required>
              <Input
                required
                placeholder="e.g. Sharma Hardware & Plywood Store"
                value={form.firmName}
                onChange={(e) => setForm({ ...form, firmName: e.target.value })}
              />
            </Field>
          </div>

          <Field label="Owner Full Name" name="ownerName" required>
            <Input
              required
              placeholder="Full name"
              value={form.ownerName}
              onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
            />
          </Field>

          <Field
            label="GSTIN (optional)"
            name="gstNumber"
            hint="Auto-extracts 2-digit state code"
          >
            <Input
              placeholder="06XXXXX1234X1Z5"
              className="font-mono"
              value={form.gstNumber}
              onChange={(e) =>
                setForm({ ...form, gstNumber: e.target.value.toUpperCase() })
              }
            />
          </Field>

          <Field label="Business Email" name="email" required>
            <Input
              required
              type="email"
              placeholder="store@domain.in"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </Field>

          <Field label="10-digit Mobile" name="mobile" required>
            <Input
              required
              placeholder="98XXXXXXXX"
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
            />
          </Field>

          <div className="sm:col-span-2">
            <Field label="Password (min 8 characters)" name="password" required>
              <Input
                required
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </Field>
          </div>

          <div className="sm:col-span-2">
            <Field label="Shop / Godown Address" name="addressLine1" required>
              <Input
                required
                placeholder="Shop No., Market / Road"
                value={form.addressLine1}
                onChange={(e) =>
                  setForm({ ...form, addressLine1: e.target.value })
                }
              />
            </Field>
          </div>

          <Field label="City" name="city" required>
            <Input
              required
              placeholder="Yamunanagar"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
          </Field>

          <Field label="Pincode" name="pincode" required>
            <Input
              required
              placeholder="135001"
              className="font-mono"
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value })}
            />
          </Field>

          <Field label="State" name="state" required>
            <Input
              required
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
            />
          </Field>

          <Field label="GST State Code" name="stateCode" required>
            <Input
              required
              className="font-mono"
              value={form.stateCode}
              onChange={(e) => setForm({ ...form, stateCode: e.target.value })}
            />
          </Field>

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
              variant="brand"
              size="lg"
              block
              loading={loading}
              className="font-semibold"
            >
              Create B2B Account &amp; Send OTP
            </Button>
          </div>
        </form>

        <p className="mt-6 text-center text-xs text-[var(--muted)]">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-mx-red hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </AuthPageLayout>
  );
}
