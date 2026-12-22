"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import {
  cleanIndianMobile,
  evaluatePasswordStrength,
  isValidEmail,
  isValidGstin,
  isValidIndianMobile,
} from "@/components/auth/auth-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/field";

export default function RegisterSupplierPage() {
  const router = useRouter();
  const [firmName, setFirmName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [gstNumber, setGstNumber] = useState("");

  const [dupEmail, setDupEmail] = useState(false);
  const [dupMobile, setDupMobile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const strength = evaluatePasswordStrength(password);

  async function checkDuplicate(field: "email" | "mobile", value: string) {
    try {
      const res = await fetch("/api/auth/check-availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(field === "email" ? { email: value } : { mobile: value }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (field === "email") setDupEmail(Boolean(data.emailExists));
      if (field === "mobile") setDupMobile(Boolean(data.mobileExists));
    } catch {
      // Non-blocking
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanMobile = cleanIndianMobile(mobile);
    const cleanEmail = email.trim().toLowerCase();

    if (firmName.trim().length < 2) {
      setError("Please enter your factory or business name.");
      return;
    }
    if (!isValidIndianMobile(cleanMobile)) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!strength.hasMinLen || !strength.hasNumber) {
      setError("Password must be at least 8 characters and include 1 number.");
      return;
    }
    if (!isValidGstin(gstNumber)) {
      setError("Enter a valid 15-character GSTIN or leave it blank.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/supplier/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firmName: firmName.trim(),
          ownerName: firmName.trim(),
          mobile: cleanMobile,
          email: cleanEmail,
          password,
          gstNumber: gstNumber.trim().toUpperCase(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create supplier account.");
        if (data.field === "email") setDupEmail(true);
        if (data.field === "mobile") setDupMobile(true);
        return;
      }

      router.push(
        `/verify-otp?mobile=${encodeURIComponent(cleanMobile)}&email=${encodeURIComponent(cleanEmail)}&role=SUPPLIER`
      );
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Register as Supplier"
      subtitle="List factory-direct hardware, plywood fittings & sanitaryware."
      footer={
        <div className="space-y-1.5">
          <p>
            Already registered?{" "}
            <Link href="/login" className="font-semibold text-[var(--accent)] hover:underline">
              Sign in
            </Link>
          </p>
          <p className="text-12">
            Buying wholesale for your store?{" "}
            <Link href="/register/buyer" className="text-[var(--ink-muted-80)] hover:text-[var(--accent)] hover:underline">
              Create Buyer account
            </Link>
          </p>
        </div>
      }
    >
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-md border border-[var(--sig-danger-bd)] bg-[var(--sig-danger-bg)] p-3 text-12 font-semibold text-[var(--sig-danger-fg)]"
        >
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="sup-name" required>Business / Contact Name</Label>
          <Input
            id="sup-name"
            value={firmName}
            onChange={(e) => setFirmName(e.target.value)}
            placeholder="Yamuna Metal Industries"
            required
          />
        </div>

        <div>
          <Label htmlFor="sup-mobile" required>Mobile Number</Label>
          <div className="flex h-11 overflow-hidden rounded-md border border-[var(--border-strong)] bg-white focus-within:border-[#0071e3] focus-within:outline-2 focus-within:outline-offset-0 focus-within:outline-[#0071e3]">
            <span className="flex shrink-0 items-center border-r border-[var(--border)] bg-[var(--surface-alt)] px-3.5 font-mono text-14 font-semibold text-[var(--ink)] select-none">
              +91
            </span>
            <input
              id="sup-mobile"
              type="tel"
              inputMode="numeric"
              value={mobile}
              onChange={(e) => {
                const v = cleanIndianMobile(e.target.value);
                setMobile(v);
                setDupMobile(false);
              }}
              onBlur={() => {
                if (isValidIndianMobile(mobile)) void checkDuplicate("mobile", mobile);
              }}
              placeholder="98765 43210"
              className="w-full bg-white px-3.5 text-14 text-[var(--ink)] outline-none placeholder:text-[var(--ink-muted)]"
              required
            />
          </div>
          {dupMobile && (
            <p className="mt-1 text-12 text-[var(--sig-danger-fg)]">
              Mobile already exists.{" "}
              <Link href="/login" className="font-semibold text-[var(--accent)] hover:underline">
                Already registered? Sign in
              </Link>
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="sup-email" required>Email Address</Label>
          <Input
            id="sup-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setDupEmail(false);
            }}
            onBlur={() => {
              if (isValidEmail(email)) void checkDuplicate("email", email);
            }}
            placeholder="sales@factory.in"
            required
          />
          {dupEmail && (
            <p className="mt-1 text-12 text-[var(--sig-danger-fg)]">
              Email already exists.{" "}
              <Link href="/login" className="font-semibold text-[var(--accent)] hover:underline">
                Already registered? Sign in
              </Link>
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="sup-password" required>Password</Label>
          <div className="relative">
            <Input
              id="sup-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 chars, include 1 number"
              className="pr-11"
              required
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--surface-alt)]"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {password && (
            <div className="mt-2">
              <div className="grid grid-cols-3 gap-1">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className={`h-1 rounded-pill ${
                      strength.score >= i
                        ? strength.score === 1
                          ? "bg-[var(--sig-danger-fg)]"
                          : strength.score === 2
                            ? "bg-[var(--accent)]"
                            : "bg-[var(--sig-ok-fg)]"
                        : "bg-[var(--border)]"
                    }`}
                  />
                ))}
              </div>
              <p className="mt-1 text-10 text-[var(--muted)]">{strength.label}</p>
            </div>
          )}
        </div>

        <div>
          <Label htmlFor="sup-gst">GSTIN (Optional — complete KYC later)</Label>
          <Input
            id="sup-gst"
            value={gstNumber}
            onChange={(e) => setGstNumber(e.target.value.toUpperCase().slice(0, 15))}
            placeholder="06AAAAA0000A1Z5"
            className="font-mono uppercase"
          />
        </div>

        <Button type="submit" variant="primary" size="lg" block loading={loading}>
          Create Supplier Account &amp; Verify
        </Button>
      </form>

      <div className="mt-5 space-y-4">
        <div className="relative flex items-center">
          <div className="flex-grow border-t border-[var(--border)]" />
          <span className="mx-3 shrink-0 text-11 font-semibold uppercase tracking-wider text-[var(--muted)]">
            or
          </span>
          <div className="flex-grow border-t border-[var(--border)]" />
        </div>
        <GoogleAuthButton role="SUPPLIER" label="Sign up with Google" />
      </div>
    </AuthShell>
  );
}
