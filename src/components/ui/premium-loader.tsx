"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { DropplyLogo } from "@/components/brand/dropply-logo";

const DEFAULT_MESSAGES = [
  "Curating factory-direct stainless steel...",
  "Preparing live MOQ & pricing...",
  "Loading verified finishes & sizes...",
];

export function PremiumStoreLoader({
  messages = DEFAULT_MESSAGES,
  compact = false,
}: {
  messages?: string[];
  compact?: boolean;
}) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (messages.length <= 1) return;
    const id = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % messages.length);
    }, 1800);
    return () => window.clearInterval(id);
  }, [messages.length]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={
        compact
          ? "flex items-center justify-between gap-4 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] px-5 py-3.5"
          : "mx-auto flex max-w-md flex-col items-center justify-center rounded-[20px] border border-[var(--border)] bg-[var(--surface)] px-8 py-6 text-center"
      }
    >
      <div className={compact ? "flex items-center gap-3" : "flex flex-col items-center gap-3"}>
        <div className="relative flex items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute -inset-1.5 animate-ping rounded-full bg-[var(--accent)]/15"
          />
          <DropplyLogo size="sm" />
        </div>

        <div className="h-5 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.p
              key={messages[idx]}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="text-13 font-medium text-[var(--muted)]"
            >
              {messages[idx]}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      <div
        className={
          compact
            ? "h-1.5 w-32 shrink-0 overflow-hidden rounded-full bg-[var(--accent-soft)]"
            : "mt-4 h-1.5 w-48 overflow-hidden rounded-full bg-[var(--accent-soft)]"
        }
      >
        <div className="h-full w-1/2 animate-bar-sweep rounded-full bg-gradient-to-r from-transparent via-[var(--accent)] to-[var(--accent-on-dark)]" />
      </div>
    </div>
  );
}
