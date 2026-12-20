"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthPageLayout } from "@/components/auth/auth-page-layout";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState("");
  const [channel, setChannel] = useState<"EMAIL" | "MOBILE">("EMAIL");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, channel }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Request failed", data.error || "Please verify your details");
        return;
      }
      toast.success("OTP Dispatched", data.message);
      router.push(
        `/reset-password?identifier=${encodeURIComponent(identifier)}&channel=${channel}`
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthPageLayout heading="Reset your Dropply trade account passcode.">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Forgot Password
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Receive a 6-digit OTP to recover access to your buyer or supplier account.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex gap-2">
            {(["EMAIL", "MOBILE"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setChannel(c)}
                className={`flex-1 rounded-md border px-3 py-2 text-xs font-semibold ${
                  channel === c
                    ? "border-neutral-900 bg-neutral-900 text-white"
                    : "border-neutral-200 bg-white text-neutral-600"
                }`}
              >
                Via {c}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              {channel === "EMAIL" ? "Registered Email Address" : "Registered 10-Digit Mobile"}
            </label>
            <input
              required
              type={channel === "EMAIL" ? "email" : "tel"}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={channel === "EMAIL" ? "orders@yourhardwarefirm.in" : "98120XXXXX"}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
            />
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Sending OTP..." : "Send Reset OTP"}
          </Button>
        </form>

        <p className="text-center text-xs text-neutral-500">
          Remembered your password?{" "}
          <Link href="/login" className="font-semibold text-neutral-900 underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </AuthPageLayout>
  );
}
