"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthPageLayout } from "@/components/auth/auth-page-layout";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

function ResetPasswordInner() {
  const sp = useSearchParams();
  const [identifier, setIdentifier] = useState(sp.get("identifier") || "");
  const [channel] = useState<"EMAIL" | "MOBILE">(
    sp.get("channel") === "MOBILE" ? "MOBILE" : "EMAIL"
  );
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, channel, code, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Reset failed", data.error || "Invalid OTP code");
        return;
      }
      toast.success("Password Updated", "Sign in with your new password.");
      router.push("/login");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-neutral-700 mb-1">
          Registered {channel === "EMAIL" ? "Email" : "Mobile"}
        </label>
        <input
          required
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-neutral-700 mb-1">6-Digit OTP</label>
        <input
          required
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="123456"
          className="w-full rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm tracking-widest outline-none focus:border-neutral-900"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-neutral-700 mb-1">
          New Password (min 8 chars)
        </label>
        <input
          required
          minLength={8}
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
        />
      </div>
      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "Updating Password..." : "Update Password"}
      </Button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthPageLayout heading="Set a strong new passcode for your trade account.">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Reset Password
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Confirm the 6-digit OTP sent to your email or WhatsApp.
          </p>
        </div>
        <Suspense fallback={<div className="text-xs text-neutral-500">Loading...</div>}>
          <ResetPasswordInner />
        </Suspense>
        <p className="text-center text-xs text-neutral-500">
          <Link href="/login" className="underline text-neutral-700">
            Back to Sign In
          </Link>
        </p>
      </div>
    </AuthPageLayout>
  );
}
