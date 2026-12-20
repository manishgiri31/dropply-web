"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import {
  cleanIndianMobile,
  isValidEmail,
  isValidIndianMobile,
} from "@/components/auth/auth-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/field";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSentMessage(null);

    const trimmed = identifier.trim();
    const isEmail = trimmed.includes("@");
    const channel = isEmail ? "email" : "mobile";
    const normalized = isEmail ? trimmed.toLowerCase() : cleanIndianMobile(trimmed);

    if (isEmail && !isValidEmail(normalized)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!isEmail && !isValidIndianMobile(normalized)) {
      setError("Please enter a valid email address or 10-digit Indian mobile number.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: normalized, channel }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send reset code right now.");
        return;
      }

      setSentMessage("If an account exists, we've sent a verification code.");
      setTimeout(() => {
        router.push(
          `/reset-password?identifier=${encodeURIComponent(normalized)}&channel=${channel}`
        );
      }, 900);
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Reset password"
      subtitle="Enter your email or mobile number to receive a 6-digit code."
      footer={
        <Link href="/login" className="font-semibold text-[var(--accent)] hover:underline">
          Back to sign in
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

      {sentMessage && (
        <div
          role="status"
          className="mb-4 flex items-start gap-2 rounded-md border border-[var(--sig-ok-bd)] bg-[var(--sig-ok-bg)] p-3 text-12 font-semibold text-[var(--sig-ok-fg)]"
        >
          <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
          <span>{sentMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="fp-identifier">Email or Mobile Number (+91)</Label>
          <Input
            id="fp-identifier"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="you@company.in or 9876543210"
            autoFocus
            required
          />
        </div>

        <Button type="submit" variant="primary" size="lg" block loading={loading}>
          Send Verification Code
        </Button>
      </form>
    </AuthShell>
  );
}
