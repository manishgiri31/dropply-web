"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dropply error boundary:", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <p className="text-[11px] font-mono uppercase tracking-[0.15em] text-[#DC2626]">
        Runtime Error
      </p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-neutral-900">
        Something went wrong loading this page
      </h1>
      <p className="mt-2 max-w-md text-sm text-neutral-500">
        {error.message || "An unexpected error occurred while processing your trade request."}
      </p>
      <div className="mt-6 flex gap-3">
        <Button onClick={reset}>Try Again</Button>
        <Link href="/">
          <Button variant="secondary">Back to Storefront</Button>
        </Link>
      </div>
    </div>
  );
}
