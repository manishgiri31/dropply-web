"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthPageLayout } from "@/components/auth/auth-page-layout";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

export default function VerifyEmailPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const router = useRouter();

  async function handleSend() {
    setSending(true);
    try {
      const res = await fetch("/api/auth/send-email-verification", { method: "POST" });
      if (res.ok) toast.success("OTP Sent", "Check your registered email inbox.");
      else toast.error("Failed", "Sign in first to verify your registered email.");
    } finally {
      setSending(false);
    }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setVerifying(true);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Verification Failed", data.error || "Invalid code");
        return;
      }
      toast.success("Email Verified", "Your email address is now verified.");
      router.push("/buyer");
    } finally {
      setVerifying(false);
    }
  }

  return (
    <AuthPageLayout heading="Verify your email to receive GST invoices & order alerts.">
      <div className="space-y-5">
        <h1 className="text-2xl font-bold text-neutral-900">Verify Trade Email</h1>
        <Button type="button" variant="secondary" onClick={handleSend} disabled={sending}>
          {sending ? "Sending..." : "Send Verification Code to My Email"}
        </Button>
        <form onSubmit={handleVerify} className="space-y-4">
          <input
            required
            type="email"
            placeholder="Registered email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
          <input
            required
            maxLength={6}
            placeholder="6-digit OTP"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
          />
          <Button type="submit" disabled={verifying} className="w-full">
            {verifying ? "Verifying..." : "Verify Email"}
          </Button>
        </form>
      </div>
    </AuthPageLayout>
  );
}
