"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { OtpInput } from "@/components/auth/otp-input";
import {
  evaluatePasswordStrength,
  maskEmail,
  maskMobile,
} from "@/components/auth/auth-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/field";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialId = searchParams.get("identifier") || "";
  const initialChannel = (searchParams.get("channel") || (initialId.includes("@") ? "email" : "mobile")) as "email" | "mobile";

  const [identifier, setIdentifier] = useState(initialId);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const strength = evaluatePasswordStrength(newPassword);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (otp.replace(/\D/g, "").length !== 6) {
      setError("Please enter the 6-digit verification code.");
      return;
    }
    if (!strength.hasMinLen || !strength.hasNumber) {
      setError("Password must be at least 8 characters and include 1 number.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: identifier.trim(),
          channel: initialChannel,
          code: otp.trim(),
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not reset password.");
        setShakeKey((k) => k + 1);
        return;
      }

      router.push("/login?reset=1");
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Set new password"
      subtitle={
        initialId
          ? `Enter the code sent to ${initialChannel === "mobile" ? maskMobile(initialId) : maskEmail(initialId)}.`
          : "Enter your verification code and choose a new password."
      }
      footer={
        <Link href="/forgot-password" className="font-semibold text-[var(--accent)] hover:underline">
          Request a new code
        </Link>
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
        {!initialId && (
          <div>
            <Label htmlFor="rp-identifier" required>Email or Mobile</Label>
            <Input
              id="rp-identifier"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@company.in or 9876543210"
              required
            />
          </div>
        )}

        <div>
          <Label required>6-Digit Verification Code</Label>
          <OtpInput
            value={otp}
            onChange={(val) => {
              setOtp(val);
              if (error) setError(null);
            }}
            disabled={loading}
            error={Boolean(error)}
            shakeKey={shakeKey}
            autoFocus={Boolean(initialId)}
          />
        </div>

        <div>
          <Label htmlFor="rp-new" required>New Password</Label>
          <div className="relative">
            <Input
              id="rp-new"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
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
          {newPassword && (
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
          <Label htmlFor="rp-confirm" required>Confirm New Password</Label>
          <Input
            id="rp-confirm"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
            required
          />
        </div>

        <Button type="submit" variant="primary" size="lg" block loading={loading}>
          Update Password
        </Button>
      </form>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface-alt)] text-14 text-[var(--muted)]">
          Loading password reset...
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
