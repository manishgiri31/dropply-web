"use client";

import React, { Suspense } from "react";
import NextTopLoader from "nextjs-toploader";
import { Toaster } from "@/components/ui/toast";
import { CartDrawerProvider } from "@/components/cart/cart-context";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { GoogleAnalytics } from "@/components/analytics/ga4";
import { InstantRouteSkeleton } from "@/components/layout/instant-route-skeleton";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <CartDrawerProvider>
      <NextTopLoader
        color="#7c4a2d"
        initialPosition={0.22}
        crawlSpeed={80}
        height={3}
        crawl={true}
        showSpinner={false}
        easing="cubic-bezier(0.22, 1, 0.36, 1)"
        speed={180}
        shadow="0 0 10px rgba(124, 74, 45, 0.45), 0 0 4px rgba(200, 138, 91, 0.4)"
        zIndex={99999}
      />
      <Suspense fallback={null}>
        <GoogleAnalytics />
      </Suspense>
      <InstantRouteSkeleton />
      {children}
      <CartDrawer />
      <Toaster />
    </CartDrawerProvider>
  );
}
