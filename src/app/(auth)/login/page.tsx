"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { OtpInput } from "@/components/auth/otp-input";
import { CheckmarkDraw, MagneticElement } from "@/components/motion/creative-effects";
import {
  cleanIndianMobile,
  formatCountdown,
  getSafeNextParam,
  isValidEmail,
  isValidGstin,
  isValidIndianMobile,
  maskEmail,
  maskMobile,
} from "@/components/auth/auth-utils";
import { Button } from "@/components/ui/button";
import { Input, PasswordInput } from "@/components/ui/input";
import { Label } from "@/components/ui/field";
import { cn } from "@/lib/utils";

type AuthMode = "mobile_otp" | "email";
type MobileStage = "enter" | "otp" | "onboarding";
type EmailSubMode = "password" | "otp";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeNext = getSafeNextParam(searchParams);
  const passwordResetSuccess = searchParams.get("reset") === "1";
  const googleError = searchParams.get("google_error");

  const [mode, setMode] = useState<AuthMode>("mobile_otp");
  const [mobileStage, setMobileStage] = useState<MobileStage>("enter");
  const [emailSubMode, setEmailSubMode] = useState<EmailSubMode>("password");
  const [emailOtpSent, setEmailOtpSent] = useState(false);

  // Inputs
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");

  // New user 1-step role setup (after passwordless mobile OTP verify)
  const [verifiedToken, setVerifiedToken] = useState("");
  const [onboardRole, setOnboardRole] = useState<"BUYER" | "SUPPLIER">("BUYER");
  const [firmName, setFirmName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [onboardEmail, setOnboardEmail] = useState("");
  const [gstNumber, setGstNumber] = useState("");

  // Feedback
  const [loading, setLoading] = useState(false);
  const [authSuccess, setAuthSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [otpExpired, setOtpExpired] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [cooldown, setCooldown] = useState(0);
  const [resendCount, setResendCount] = useState(0);

  useEffect(() => {
    if (googleError) {
      setError(
        googleError === "not_configured"
          ? "Google sign-in is not configured on this environment yet."
          : "Google sign-in could not be completed. Please try again."
      );
    }
  }, [googleError]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  function resetFeedback() {
    setError(null);
    setOtpExpired(false);
  }

  function startCooldown() {
    const nextCount = resendCount + 1;
    setResendCount(nextCount);
    const secs = nextCount >= 5 ? 900 : nextCount >= 3 ? 60 : 30;
    setCooldown(secs);
  }

  async function handleSendOtp(channel: "mobile" | "email") {
    resetFeedback();
    const target =
      channel === "mobile" ? cleanIndianMobile(mobile) : email.trim().toLowerCase();

    if (channel === "mobile" && !isValidIndianMobile(target)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (channel === "email" && !isValidEmail(target)) {
      setError("Enter a valid email address.");
      return;
    }
    if (resendCount >= 5) {
      setError("Maximum resend attempts reached. Please wait 15 minutes before trying again.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, target, purpose: "login" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send code right now. Please try again.");
        if (data.retryAfterSeconds) setCooldown(Number(data.retryAfterSeconds));
        return;
      }
      setOtp("");
      startCooldown();
      if (channel === "mobile") {
        setMobileStage("otp");
      } else {
        setEmailOtpSent(true);
      }
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(channel: "mobile" | "email", codeValue?: string) {
    resetFeedback();
    const code = (codeValue ?? otp).replace(/\D/g, "");
    if (code.length !== 6) {
      setError("Please enter the full 6-digit code.");
      return;
    }
    const target =
      channel === "mobile" ? cleanIndianMobile(mobile) : email.trim().toLowerCase();

    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel,
          target,
          code,
          purpose: "login",
          ...(safeNext ? { next: safeNext } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid verification code.");
        setOtpExpired(Boolean(data.expired));
        setShakeKey((k) => k + 1);
        return;
      }

      if (data.isNewUser && data.verifiedToken) {
        setVerifiedToken(data.verifiedToken);
        setMobileStage("onboarding");
        return;
      }

      setAuthSuccess(true);
      setTimeout(() => {
        router.push(data.redirectTo || safeNext || "/");
        router.refresh();
      }, 280);
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    resetFeedback();
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: cleanEmail,
          password,
          ...(safeNext ? { next: safeNext } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Incorrect email or password.");
        return;
      }
      setAuthSuccess(true);
      setTimeout(() => {
        router.push(data.redirectTo || safeNext || "/");
        router.refresh();
      }, 280);
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCompleteSignup(e: React.FormEvent) {
    e.preventDefault();
    resetFeedback();
    if (firmName.trim().length < 2 || ownerName.trim().length < 2) {
      setError("Please enter your business and contact name.");
      return;
    }
    if (!isValidEmail(onboardEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (gstNumber && !isValidGstin(gstNumber)) {
      setError("Enter a valid 15-character GSTIN or leave blank.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/complete-signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verifiedToken,
          role: onboardRole,
          firmName: firmName.trim(),
          ownerName: ownerName.trim(),
          email: onboardEmail.trim().toLowerCase(),
          gstNumber: gstNumber.trim().toUpperCase(),
          ...(safeNext ? { next: safeNext } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not complete account setup.");
        return;
      }
      setAuthSuccess(true);
      setTimeout(() => {
        router.push(data.redirectTo || "/");
        router.refresh();
      }, 280);
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const registerQuery = safeNext ? `?next=${encodeURIComponent(safeNext)}` : "";

  return (
    <AuthShell
      loading={loading || authSuccess}
      title={
        mobileStage === "onboarding"
          ? "Complete your profile"
          : mobileStage === "otp" && mode === "mobile_otp"
            ? "Enter verification code"
            : emailOtpSent && mode === "email" && emailSubMode === "otp"
              ? "Check your email"
              : "Sign in to Dropply"
      }
      subtitle={
        mobileStage === "onboarding"
          ? "One last step to set up your wholesale account."
          : mobileStage === "otp" && mode === "mobile_otp"
            ? undefined
            : emailOtpSent && mode === "email" && emailSubMode === "otp"
              ? undefined
              : "Wholesale hardware, plywood fittings & sanitaryware."
      }
      footer={
        <div className="space-y-1.5">
          <p>
            New to Dropply?{" "}
            <Link href={`/register/buyer${registerQuery}`} className="font-semibold text-[var(--accent)] hover:underline">
              Create Buyer account
            </Link>
          </p>
          <p className="text-12">
            Want to supply wholesale?{" "}
            <Link href={`/register/supplier${registerQuery}`} className="text-[var(--ink-muted-80)] hover:text-[var(--accent)] hover:underline">
              Register as Supplier
            </Link>
          </p>
        </div>
      }
    >
      {/* Authenticated Success Animation */}
      {authSuccess ? (
        <div className="flex flex-col items-center justify-center py-10 text-center animate-fade-in">
          <CheckmarkDraw />
          <p className="mt-4 text-base font-semibold text-[var(--ink)]">Signed in successfully</p>
          <p className="mt-1 text-13 text-[var(--muted)]">Redirecting to your workspace...</p>
          <div className="mt-5 h-1.5 w-48 overflow-hidden rounded-full bg-[var(--accent-soft)]">
            <div className="h-full w-full origin-left animate-[pulse-flat_1s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-[var(--accent)] via-[var(--accent-on-dark)] to-[var(--accent)]" />
          </div>
        </div>
      ) : (
        <>
      {/* Password Reset Banner */}
      {passwordResetSuccess && (
        <div
          role="status"
          className="mb-5 flex items-start gap-2.5 rounded-md border border-[var(--sig-ok-bd)] bg-[var(--sig-ok-bg)] p-3 text-12 font-semibold text-[var(--sig-ok-fg)]"
        >
          <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
          <span>Password updated. Please sign in with your new password.</span>
        </div>
      )}

      {/* Segmented Pill Toggle */}
      {mobileStage !== "onboarding" && (
        <div
          role="tablist"
          aria-label="Sign-in method"
          className="mb-6 grid grid-cols-2 rounded-pill border border-[var(--border)] bg-[var(--surface-alt)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "mobile_otp"}
            onClick={() => {
              resetFeedback();
              setMode("mobile_otp");
              setEmailOtpSent(false);
            }}
            className={cn(
              "rounded-pill py-2 text-12 font-semibold transition-all duration-200",
              mode === "mobile_otp"
                ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border)]"
                : "border border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
            )}
          >
            Mobile OTP
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "email"}
            onClick={() => {
              resetFeedback();
              setMode("email");
              setMobileStage("enter");
            }}
            className={cn(
              "rounded-pill py-2 text-12 font-semibold transition-all duration-200",
              mode === "email"
                ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border)]"
                : "border border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
            )}
          >
            Email
          </button>
        </div>
      )}

      {/* Inline Error Alert */}
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-md border border-[var(--sig-danger-bd)] bg-[var(--sig-danger-bg)] p-3 text-12 font-semibold text-[var(--sig-danger-fg)]"
        >
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {mobileStage === "enter" && (
        <div className="mb-5 space-y-4">
          <GoogleAuthButton next={safeNext} label="Continue with Google" />
          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-[var(--border)]" />
            <span className="mx-3 shrink-0 text-11 font-semibold uppercase tracking-wider text-[var(--muted)]">
              or
            </span>
            <div className="flex-grow border-t border-[var(--border)]" />
          </div>
        </div>
      )}

      {/* MODE 1: MOBILE OTP */}
      {mode === "mobile_otp" && mobileStage === "enter" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSendOtp("mobile");
          }}
          className="space-y-4"
        >
          <div>
            <Label htmlFor="login-mobile">Mobile Number</Label>
            <div className="flex h-11 overflow-hidden rounded-md border border-[var(--border-strong)] bg-[var(--input-bg)] transition-shadow focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--accent)]/20">
              <span className="flex shrink-0 items-center border-r border-[var(--border)] bg-[var(--surface-alt)] px-3.5 font-mono text-14 font-semibold text-[var(--ink)] select-none">
                +91
              </span>
              <input
                id="login-mobile"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                autoFocus
                value={mobile}
                onChange={(e) => setMobile(cleanIndianMobile(e.target.value))}
                placeholder="98765 43210"
                className="w-full bg-transparent px-3.5 text-14 text-[var(--ink)] outline-none placeholder:text-[var(--ink-muted)]"
              />
            </div>
            <p className="mt-1.5 text-12 text-[var(--muted)]">
              We&apos;ll send a 6-digit one-time code via SMS.
            </p>
          </div>

          <MagneticElement className="w-full">
            <Button type="submit" variant="primary" size="lg" block loading={loading}>
              Send OTP
            </Button>
          </MagneticElement>
        </form>
      )}

      {/* MOBILE OTP VERIFY */}
      {mode === "mobile_otp" && mobileStage === "otp" && (
        <div className="space-y-5">
          <p className="text-center text-14 text-[var(--muted)]">
            Sent to <strong className="font-mono text-[var(--ink)]">{maskMobile(mobile)}</strong>{" "}
            <button
              type="button"
              onClick={() => {
                resetFeedback();
                setMobileStage("enter");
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
            onComplete={(code) => void handleVerifyOtp("mobile", code)}
            disabled={loading}
            error={Boolean(error)}
            shakeKey={shakeKey}
          />

          {otpExpired ? (
            <Button
              type="button"
              variant="secondary"
              size="lg"
              block
              loading={loading}
              onClick={() => void handleSendOtp("mobile")}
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
              onClick={() => void handleVerifyOtp("mobile")}
            >
              Verify &amp; Continue
            </Button>
          )}

          <p className="text-center text-12 text-[var(--muted)]">
            {cooldown > 0 ? (
              <span>Resend OTP in {formatCountdown(cooldown)}</span>
            ) : (
              <button
                type="button"
                onClick={() => void handleSendOtp("mobile")}
                className="font-semibold text-[var(--accent)] hover:underline"
              >
                Resend code
              </button>
            )}
          </p>
        </div>
      )}

      {/* 1-STEP ROLE ONBOARDING FOR NEW MOBILE NUMBERS */}
      {mobileStage === "onboarding" && (
        <form onSubmit={handleCompleteSignup} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(["BUYER", "SUPPLIER"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setOnboardRole(r)}
                className={cn(
                  "rounded-pill border py-2.5 text-14 font-semibold transition-colors",
                  onboardRole === r
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border)] bg-white text-[var(--ink)] hover:border-[var(--ink)]"
                )}
              >
                {r === "BUYER" ? "B2B Buyer" : "Supplier"}
              </button>
            ))}
          </div>

          <div>
            <Label required>Business Name</Label>
            <Input
              value={firmName}
              onChange={(e) => setFirmName(e.target.value)}
              placeholder="Firm or shop name"
              required
            />
          </div>
          <div>
            <Label required>Contact Person</Label>
            <Input
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="Full name"
              required
            />
          </div>
          <div>
            <Label required>Email Address</Label>
            <Input
              type="email"
              value={onboardEmail}
              onChange={(e) => setOnboardEmail(e.target.value)}
              placeholder="you@company.in"
              required
            />
          </div>
          <div>
            <Label>GSTIN (Optional)</Label>
            <Input
              value={gstNumber}
              onChange={(e) => setGstNumber(e.target.value.toUpperCase().slice(0, 15))}
              placeholder="06AAAAA0000A1Z5"
              className="font-mono uppercase"
            />
          </div>

          <Button type="submit" variant="primary" size="lg" block loading={loading}>
            Create Account &amp; Continue
          </Button>
        </form>
      )}

      {/* MODE 2A: EMAIL + PASSWORD */}
      {mode === "email" && emailSubMode === "password" && (
        <form onSubmit={handlePasswordLogin} className="space-y-4">
          <div>
            <Label htmlFor="login-email">Email Address</Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.in"
              required
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="login-password" className="text-12 font-semibold text-[var(--ink-muted-80)]">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-12 font-semibold text-[var(--accent)] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>

          <MagneticElement className="w-full">
            <Button type="submit" variant="primary" size="lg" block loading={loading}>
              Sign in
            </Button>
          </MagneticElement>

          <button
            type="button"
            onClick={() => {
              resetFeedback();
              setEmailSubMode("otp");
              setEmailOtpSent(false);
              setOtp("");
            }}
            className="block w-full pt-1 text-center text-12 font-semibold text-[var(--accent)] hover:underline"
          >
            Sign in with Email OTP instead
          </button>
        </form>
      )}

      {/* MODE 2B: PASSWORDLESS EMAIL OTP */}
      {mode === "email" && emailSubMode === "otp" && !emailOtpSent && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSendOtp("email");
          }}
          className="space-y-4"
        >
          <div>
            <Label htmlFor="login-email-otp">Email Address</Label>
            <Input
              id="login-email-otp"
              type="email"
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.in"
              required
            />
            <p className="mt-1.5 text-12 text-[var(--muted)]">
              We&apos;ll send a 6-digit sign-in code to your inbox.
            </p>
          </div>
          <Button type="submit" variant="primary" size="lg" block loading={loading}>
            Send Email Code
          </Button>
          <button
            type="button"
            onClick={() => {
              resetFeedback();
              setEmailSubMode("password");
            }}
            className="block w-full pt-1 text-center text-12 font-semibold text-[var(--ink-muted-80)] hover:text-[var(--accent)] hover:underline"
          >
            Use password instead
          </button>
        </form>
      )}

      {mode === "email" && emailSubMode === "otp" && emailOtpSent && (
        <div className="space-y-5">
          <p className="text-center text-14 text-[var(--muted)]">
            Sent to <strong className="text-[var(--ink)]">{maskEmail(email)}</strong>{" "}
            <button
              type="button"
              onClick={() => {
                resetFeedback();
                setEmailOtpSent(false);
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
            onComplete={(code) => void handleVerifyOtp("email", code)}
            disabled={loading}
            error={Boolean(error)}
            shakeKey={shakeKey}
          />

          {otpExpired ? (
            <Button
              type="button"
              variant="secondary"
              size="lg"
              block
              loading={loading}
              onClick={() => void handleSendOtp("email")}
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
              onClick={() => void handleVerifyOtp("email")}
            >
              Verify &amp; Sign in
            </Button>
          )}

          <p className="text-center text-12 text-[var(--muted)]">
            {cooldown > 0 ? (
              <span>Resend OTP in {formatCountdown(cooldown)}</span>
            ) : (
              <>
                Didn&apos;t get it? Check spam or{" "}
                <button
                  type="button"
                  onClick={() => void handleSendOtp("email")}
                  className="font-semibold text-[var(--accent)] hover:underline"
                >
                  resend
                </button>
              </>
            )}
          </p>
        </div>
      )}
        </>
      )}
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface-alt)] px-4">
          <div className="relative w-full max-w-[440px] overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-8">
            <div className="absolute inset-x-0 top-0 h-[3.5px] overflow-hidden bg-[var(--accent-soft)]">
              <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-transparent via-[var(--accent)] to-[var(--accent-on-dark)]" />
            </div>
            <div className="mx-auto h-7 w-36 rounded-sm bg-[var(--surface-alt)]" />
            <div className="mx-auto mt-3 h-4 w-56 rounded-sm bg-[var(--surface-alt)]" />
            <div className="mt-7 h-10 w-full rounded-full bg-[var(--surface-alt)]" />
            <div className="mt-4 h-11 w-full rounded-sm bg-[var(--surface-alt)]" />
            <div className="mt-4 h-11 w-full rounded-full bg-[var(--surface-alt)]" />
          </div>
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
