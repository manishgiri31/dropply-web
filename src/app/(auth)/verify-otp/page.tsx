"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { OtpInput } from "@/components/auth/otp-input";
import {
  formatCountdown,
  maskEmail,
  maskMobile,
} from "@/components/auth/auth-utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

function VerifyOtpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialMobile = searchParams.get("mobile") || "";
  const initialEmail = searchParams.get("email") || "";
  const roleHint = (searchParams.get("role") || "").toUpperCase();

  const [mobile, setMobile] = useState(initialMobile);
  const [email, setEmail] = useState(initialEmail);
  const [activeChannel, setActiveChannel] = useState<"mobile" | "email">(
    initialMobile ? "mobile" : "email"
  );
  const [mobileDone, setMobileDone] = useState(false);
  const [emailDone, setEmailDone] = useState(false);
  const [resolvedRedirect, setResolvedRedirect] = useState(
    roleHint === "SUPPLIER" ? "/supplier/onboarding" : roleHint === "ADMIN" ? "/admin" : "/buyer"
  );

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [cooldown, setCooldown] = useState(30);
  const [resendCount, setResendCount] = useState(0);

  // Fill destinations from /api/auth/me if missing in query params
  useEffect(() => {
    if (mobile && email) return;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) {
          if (!mobile && d.user.mobile) setMobile(d.user.mobile);
          if (!email && d.user.email) setEmail(d.user.email);
        }
      })
      .catch(() => {});
  }, [mobile, email]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const currentTarget = activeChannel === "mobile" ? mobile : email;

  async function handleResend() {
    setError(null);
    setExpired(false);
    if (!currentTarget) return;
    if (resendCount >= 5) {
      setError("Maximum 5 resends per 15 minutes reached. Please try again later.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: activeChannel,
          target: currentTarget,
          purpose: "register",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to resend code.");
        if (data.retryAfterSeconds) setCooldown(Number(data.retryAfterSeconds));
        return;
      }
      setOtp("");
      const nextCount = resendCount + 1;
      setResendCount(nextCount);
      setCooldown(nextCount >= 5 ? 900 : nextCount >= 3 ? 60 : 30);
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(codeValue?: string) {
    setError(null);
    setExpired(false);
    const code = (codeValue ?? otp).replace(/\D/g, "");
    if (code.length !== 6) {
      setError("Enter all 6 digits.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: activeChannel,
          target: currentTarget,
          code,
          purpose: "register",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid code.");
        setExpired(Boolean(data.expired));
        setShakeKey((k) => k + 1);
        return;
      }

      if (data.redirectTo) {
        setResolvedRedirect(data.redirectTo);
      }

      if (activeChannel === "mobile") {
        setMobileDone(true);
        setOtp("");
        if (email && !emailDone) {
          setActiveChannel("email");
          setCooldown(30);
        } else {
          router.push(data.redirectTo || resolvedRedirect);
          router.refresh();
        }
      } else {
        setEmailDone(true);
        router.push(data.redirectTo || resolvedRedirect);
        router.refresh();
      }
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title={activeChannel === "mobile" ? "Verify mobile number" : "Verify email address"}
      subtitle={
        activeChannel === "mobile"
          ? "Enter the 6-digit SMS code sent via StartMessaging."
          : "Enter the 6-digit code sent to your inbox."
      }
      footer={
        <p className="text-12">
          Need to change your details?{" "}
          <Link
            href={roleHint === "SUPPLIER" ? "/register/supplier" : "/register/buyer"}
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            Change
          </Link>
        </p>
      }
    >
      {/* Dual verification progress */}
      <div className="mb-6 flex items-center justify-center gap-2">
        <Badge tone={mobileDone ? "ok" : activeChannel === "mobile" ? "info" : "neutral"}>
          {mobileDone && <CheckCircle2 size={12} />}
          1. Mobile OTP
        </Badge>
        {email && (
          <Badge tone={emailDone ? "ok" : activeChannel === "email" ? "info" : "neutral"}>
            {emailDone && <CheckCircle2 size={12} />}
            2. Email OTP
          </Badge>
        )}
      </div>

      {/* Masked destination */}
      <p className="mb-5 text-center text-14 text-[var(--muted)]">
        Code sent to{" "}
        <strong className="font-mono text-[var(--ink)]">
          {activeChannel === "mobile" ? maskMobile(mobile) : maskEmail(email)}
        </strong>
      </p>

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-md border border-[var(--sig-danger-bd)] bg-[var(--sig-danger-bg)] p-3 text-12 font-semibold text-[var(--sig-danger-fg)]"
        >
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-5">
        <OtpInput
          value={otp}
          onChange={(val) => {
            setOtp(val);
            if (error) setError(null);
          }}
          onComplete={(code) => void handleVerify(code)}
          disabled={loading}
          error={Boolean(error)}
          shakeKey={shakeKey}
        />

        {expired ? (
          <Button
            type="button"
            variant="secondary"
            size="lg"
            block
            loading={loading}
            onClick={handleResend}
          >
            Send new code
          </Button>
        ) : (
          <Button
            type="button"
            variant="primary"
            size="lg"
            block
            loading={loading}
            disabled={otp.length !== 6}
            onClick={() => void handleVerify()}
          >
            Verify {activeChannel === "mobile" ? "Mobile" : "Email"}
          </Button>
        )}

        {/* Resend Timer & Spam Hint */}
        <p className="text-center text-12 text-[var(--muted)]">
          {cooldown > 0 ? (
            <span>Resend OTP in {formatCountdown(cooldown)}</span>
          ) : activeChannel === "email" ? (
            <>
              Didn&apos;t get it? Check spam or{" "}
              <button
                type="button"
                onClick={handleResend}
                className="font-semibold text-[var(--accent)] hover:underline"
              >
                resend
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleResend}
              className="font-semibold text-[var(--accent)] hover:underline"
            >
              Resend code
            </button>
          )}
        </p>

        {/* Allow continuing after Mobile verified so buyers aren't blocked */}
        {activeChannel === "email" && mobileDone && (
          <button
            type="button"
            onClick={() => {
              router.push(resolvedRedirect);
              router.refresh();
            }}
            className="block w-full pt-1 text-center text-12 font-semibold text-[var(--ink-muted-80)] hover:text-[var(--accent)] hover:underline"
          >
            Skip for now &amp; verify email later from dashboard
          </button>
        )}
      </div>
    </AuthShell>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface-alt)] text-14 text-[var(--muted)]">
          Loading verification...
        </div>
      }
    >
      <VerifyOtpContent />
    </Suspense>
  );
}
