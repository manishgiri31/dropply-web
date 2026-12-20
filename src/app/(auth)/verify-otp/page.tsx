"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthPageLayout } from "@/components/auth/auth-page-layout";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";

export default function VerifyOtpPage() {
  const router = useRouter();
  const [channel, setChannel] = useState<"MOBILE" | "EMAIL">("MOBILE");
  const [target, setTarget] = useState("");
  const [code, setCode] = useState("");
  const [role, setRole] = useState<string>("BUYER");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) {
          setRole(d.user.role);
          setTarget(channel === "MOBILE" ? d.user.mobile : d.user.email);
        }
      })
      .catch(() => {});
  }, [channel]);

  async function handleResend() {
    const res = await fetch("/api/auth/otp/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target, channel, purpose: "REGISTER" }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error("Failed to send OTP", data.error);
    } else {
      toast.info("OTP dispatched", data.message || "Check console output in dev mode.");
    }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, channel, purpose: "REGISTER", code }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Verification failed", data.error);
        return;
      }

      toast.success("Account verified", "Opening your Dropply portal...");
      router.push(role === "SUPPLIER" ? "/supplier" : "/buyer");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthPageLayout>
      <div>
        <p className="font-mono text-12 uppercase tracking-[0.14em] text-mx-red">
          SECURITY VERIFICATION
        </p>
        <h1 className="mt-2 font-display text-[28px] font-semibold tracking-tight text-mx-black">
          Verify Account OTP
        </h1>
        <p className="mt-1 text-14 text-[var(--muted)]">
          Enter the 6-digit verification code sent to your mobile or email.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2">
          {(["MOBILE", "EMAIL"] as const).map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setChannel(ch)}
              className={`rounded-sm border py-2 text-xs font-semibold transition-colors ${
                channel === ch
                  ? "border-mx-black bg-mx-black text-white"
                  : "border-[var(--line)] bg-white text-mx-black hover:border-mx-black"
              }`}
            >
              {ch} OTP
            </button>
          ))}
        </div>

        <form onSubmit={handleVerify} className="mt-5 space-y-4">
          <Field
            label={channel === "MOBILE" ? "10-digit Mobile" : "Email Address"}
            name="target"
            required
          >
            <Input
              required
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </Field>

          <Field label="6-Digit Code" name="code" required>
            <Input
              required
              maxLength={6}
              placeholder="000000"
              className="text-center font-mono text-xl tracking-[0.35em]"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </Field>

          <Button
            type="submit"
            variant="brand"
            size="lg"
            block
            loading={loading}
            className="font-semibold"
          >
            Verify &amp; Continue
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="md"
            block
            onClick={handleResend}
          >
            Resend OTP
          </Button>
        </form>
      </div>
    </AuthPageLayout>
  );
}
