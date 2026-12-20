"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthPageLayout } from "@/components/auth/auth-page-layout";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Login failed";
        setError(msg);
        toast.error("Sign in failed", msg);
        return;
      }

      toast.success("Signed in", "Redirecting to your Dropply workspace...");

      if (!data.user.verified) {
        router.push("/verify-otp");
        return;
      }

      if (nextPath) {
        router.push(nextPath);
      } else if (data.user.role === "BUYER") {
        router.push("/buyer");
      } else if (data.user.role === "SUPPLIER") {
        router.push("/supplier");
      } else {
        router.push("/admin");
      }
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <p className="font-mono text-12 uppercase tracking-[0.14em] text-mx-red">
        ACCOUNT ACCESS
      </p>
      <h1 className="mt-2 font-display text-[28px] font-semibold tracking-tight text-mx-black">
        Sign in to Dropply
      </h1>
      <p className="mt-1.5 text-14 text-[var(--muted)]">
        Access your B2B Buyer, Supplier, or Admin Console.
      </p>

      <form onSubmit={onSubmit} className="mt-7 space-y-4">
        <Field label="Email or 10-digit Mobile" name="identifier" required>
          <Input
            type="text"
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="owner@hardwarestore.in"
          />
        </Field>

        <Field label="Password" name="password" required>
          <Input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
          />
        </Field>

        {error && (
          <div
            data-tone="danger"
            className="rounded-sm border border-[var(--tone-bd)] bg-[var(--tone-bg)] px-3 py-2 text-xs font-medium text-[var(--tone-fg)]"
          >
            {error}
          </div>
        )}

        <Button
          type="submit"
          variant="brand"
          size="lg"
          block
          loading={loading}
          className="font-semibold"
        >
          Sign In
        </Button>
      </form>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-5 text-xs text-[var(--muted)]">
        <Link
          href="/register/buyer"
          className="font-semibold text-mx-red hover:underline"
        >
          New B2B Buyer? Register &rsaquo;
        </Link>
        <Link
          href="/register/supplier"
          className="font-semibold text-mx-black hover:underline"
        >
          Onboard as Supplier &rsaquo;
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <AuthPageLayout>
      <Suspense fallback={<div className="skeleton h-80 w-full" />}>
        <LoginForm />
      </Suspense>
    </AuthPageLayout>
  );
}
