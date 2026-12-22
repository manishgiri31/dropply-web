"use client";

import React, { Suspense } from "react";
import NextTopLoader from "nextjs-toploader";
import { Toaster } from "@/components/ui/toast";
import { CartDrawerProvider } from "@/components/cart/cart-context";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { GoogleAnalytics } from "@/components/analytics/ga4";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <CartDrawerProvider>
      <NextTopLoader
        color="#0071e3"
        initialPosition={0.08}
        crawlSpeed={120}
        height={2}
        crawl={true}
        showSpinner={false}
        easing="ease"
        speed={160}
        shadow={false}
        zIndex={99999}
      />
      <Suspense fallback={null}>
        <GoogleAnalytics />
      </Suspense>
      {children}
      <CartDrawer />
      <Toaster />
    </CartDrawerProvider>
  );
}
