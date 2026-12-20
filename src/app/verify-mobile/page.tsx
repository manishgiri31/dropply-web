"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function VerifyMobileRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/verify-otp");
  }, [router]);
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-sm text-neutral-500">
      Redirecting to OTP Verification...
    </div>
  );
}
