"use client";

import React from "react";
import NextTopLoader from "nextjs-toploader";
import { Toaster } from "@/components/ui/toast";
import { CartDrawerProvider } from "@/components/cart/cart-context";
import { CartDrawer } from "@/components/cart/cart-drawer";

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
      {children}
      <CartDrawer />
      <Toaster />
    </CartDrawerProvider>
  );
}
