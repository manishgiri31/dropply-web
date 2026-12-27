"use client";

import React, { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { PremiumStoreLoader } from "@/components/ui/premium-loader";
import { Skeleton, SkeletonProductGrid } from "@/components/ui/skeleton";

function RouteTransitionListener({
  onRouteSettled,
}: {
  onRouteSettled: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;

  useEffect(() => {
    onRouteSettled();
  }, [routeKey, onRouteSettled]);

  return null;
}

/**
 * Provides instant (0ms) click feedback on internal navigation by smoothly
 * transitioning into a branded skeleton overlay until the destination route
 * finishes loading.
 */
export function InstantRouteSkeleton() {
  const [navigating, setNavigating] = useState(false);

  const settle = React.useCallback(() => {
    setNavigating(false);
  }, []);

  useEffect(() => {
    function handleDocumentClick(e: MouseEvent) {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;

      if (
        anchor.target === "_blank" ||
        anchor.hasAttribute("download") ||
        anchor.getAttribute("href")?.startsWith("#")
      ) {
        return;
      }

      let dest: URL;
      try {
        dest = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (dest.origin !== window.location.origin) return;

      const current = window.location.pathname + window.location.search;
      const next = dest.pathname + dest.search;
      if (current === next) return;

      setNavigating(true);
    }

    document.addEventListener("click", handleDocumentClick, true);
    return () => document.removeEventListener("click", handleDocumentClick, true);
  }, []);

  // Safety timeout so the overlay can never stay stuck if navigation aborts
  useEffect(() => {
    if (!navigating) return;
    const id = window.setTimeout(() => setNavigating(false), 8000);
    return () => window.clearTimeout(id);
  }, [navigating]);

  return (
    <>
      <Suspense fallback={null}>
        <RouteTransitionListener onRouteSettled={settle} />
      </Suspense>

      <AnimatePresence>
        {navigating && (
          <motion.div
            key="instant-route-skeleton"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="fixed inset-x-0 bottom-0 top-14 z-[9980] overflow-y-auto bg-[var(--surface)]"
          >
            <div className="mx-auto max-w-page px-4 py-6 md:px-6 lg:px-8 space-y-8">
              <PremiumStoreLoader compact />
              <div className="space-y-4">
                <Skeleton className="h-7 w-48" />
                <SkeletonProductGrid count={8} />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
