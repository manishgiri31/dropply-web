"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, PhoneCall } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { OtpInput } from "@/components/auth/otp-input";
import {
  cleanIndianMobile,
  formatCountdown,
  isValidGstin,
  isValidIndianMobile,
  maskMobile,
} from "@/components/auth/auth-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/field";
import { CheckmarkDraw, MagneticElement } from "@/components/motion/creative-effects";
import { cn } from "@/lib/utils";

function VerifyMobileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isGoogle = searchParams.get("google") === "1";
  const isNewGoogleUser = searchParams.get("new") === "1";

  const [stage, setStage] = useState<"enter" | "otp" | "done">("enter");
  const [role, setRole] = useState<"BUYER" | "SUPPLIER">("BUYER");
  const [firmName, setFirmName] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  useEffect(() => {
    if (!isGoogle) {
      router.replace("/verify-otp");
    }
  }, [isGoogle, router]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  if (!isGoogle) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-[var(--muted)]">
        Redirecting to OTP Verification...
      </div>
    );
  }

  async function handleSendOtp(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    const clean = cleanIndianMobile(mobile);
    if (!isValidIndianMobile(clean)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (isNewGoogleUser && firmName.trim().length < 2) {
      setError("Please enter your business or shop name.");
      return;
    }
    if (gstNumber && !isValidGstin(gstNumber)) {
      setError("Enter a valid 15-character GSTIN or leave blank.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: "mobile",
          target: clean,
          purpose: "register",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send OTP right now.");
        if (data.retryAfterSeconds) setCooldown(Number(data.retryAfterSeconds));
        return;
      }
      setOtp("");
      setCooldown(30);
      setStage("otp");
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyPhone(codeOverride?: string) {
    setError(null);
    const code = (codeOverride ?? otp).replace(/\D/g, "");
    if (code.length !== 6) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/google/complete-phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mobile: cleanIndianMobile(mobile),
          code,
          ...(isNewGoogleUser
            ? {
                role,
                firmName: firmName.trim(),
                gstNumber: gstNumber.trim().toUpperCase(),
              }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid verification code.");
        setShakeKey((k) => k + 1);
        return;
      }

      setStage("done");
      setTimeout(() => {
        router.push(data.redirectTo || "/");
        router.refresh();
      }, 300);
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title={
        stage === "done"
          ? "Phone verified"
          : stage === "otp"
            ? "Verify your mobile"
            : "Verify phone to continue"
      }
      subtitle={
        stage === "done"
          ? "Your Google account and mobile number are now linked."
          : "Dropply requires a verified Indian mobile number for order & GST alerts."
      }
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

      {stage === "done" && (
        <div className="flex flex-col items-center justify-center py-8 text-center animate-fade-in">
          <CheckmarkDraw />
          <p className="mt-4 text-14 text-[var(--muted)]">Redirecting to your dashboard...</p>
        </div>
      )}

      {stage === "enter" && (
        <form onSubmit={handleSendOtp} className="space-y-4">
          {isNewGoogleUser && (
            <>
              <div className="grid grid-cols-2 gap-2">
                {(["BUYER", "SUPPLIER"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={cn(
                      "rounded-pill border py-2 text-13 font-semibold transition-colors",
                      role === r
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]"
                    )}
                  >
                    {r === "BUYER" ? "B2B Buyer" : "Supplier"}
                  </button>
                ))}
              </div>

              <div>
                <Label required htmlFor="google-firm">Business / Firm Name</Label>
                <Input
                  id="google-firm"
                  value={firmName}
                  onChange={(e) => setFirmName(e.target.value)}
                  placeholder="Shree Ganesh Hardware"
                  required
                />
              </div>

              <div>
                <Label htmlFor="google-gst">GSTIN (Optional)</Label>
                <Input
                  id="google-gst"
                  value={gstNumber}
                  onChange={(e) => setGstNumber(e.target.value.toUpperCase().slice(0, 15))}
                  placeholder="06AAAAA0000A1Z5"
                  className="font-mono uppercase"
                />
              </div>
            </>
          )}

          <div>
            <Label required htmlFor="google-mobile">Mobile Number</Label>
            <div className="flex h-11 overflow-hidden rounded-md border border-[var(--border-strong)] bg-[var(--input-bg)] transition-shadow focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--accent)]/20">
              <span className="flex shrink-0 items-center border-r border-[var(--border)] bg-[var(--surface-alt)] px-3.5 font-mono text-14 font-semibold text-[var(--ink)] select-none">
                +91
              </span>
              <input
                id="google-mobile"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                autoFocus
                value={mobile}
                onChange={(e) => setMobile(cleanIndianMobile(e.target.value))}
                placeholder="98765 43210"
                className="w-full bg-transparent px-3.5 text-14 text-[var(--ink)] outline-none placeholder:text-[var(--ink-muted)]"
                required
              />
            </div>
          </div>

          <MagneticElement className="w-full">
            <Button type="submit" variant="primary" size="lg" block loading={loading}>
              <PhoneCall size={16} /> Send Verification OTP
            </Button>
          </MagneticElement>
        </form>
      )}

      {stage === "otp" && (
        <div className="space-y-5">
          <p className="text-center text-14 text-[var(--muted)]">
            Code sent to <strong className="font-mono text-[var(--ink)]">{maskMobile(mobile)}</strong>{" "}
            <button
              type="button"
              onClick={() => {
                setStage("enter");
                setOtp("");
              }}
              className="ml-1 font-semibold text-[var(--accent)] hover:underline"
            >
              Change
            </button>
          </p>

          <OtpInput
            value={otp}
            onChange={(val) => {
              setOtp(val);
              if (error) setError(null);
            }}
            onComplete={(code) => void handleVerifyPhone(code)}
            disabled={loading}
            error={Boolean(error)}
            shakeKey={shakeKey}
          />

          <MagneticElement className="w-full">
            <Button
              type="button"
              variant="primary"
              size="lg"
              block
              loading={loading}
              disabled={otp.length !== 6}
              onClick={() => void handleVerifyPhone()}
            >
              Verify Phone &amp; Finish
            </Button>
          </MagneticElement>

          <p className="text-center text-12 text-[var(--muted)]">
            {cooldown > 0 ? (
              <span>Resend OTP in {formatCountdown(cooldown)}</span>
            ) : (
              <button
                type="button"
                onClick={() => void handleSendOtp()}
                className="font-semibold text-[var(--accent)] hover:underline"
              >
                Resend code
              </button>
            )}
          </p>
        </div>
      )}
    </AuthShell>
  );
}

export default function VerifyMobilePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface-alt)] text-14 text-[var(--muted)]">
          Loading verification...
        </div>
      }
    >
      <VerifyMobileContent />
    </Suspense>
  );
}
