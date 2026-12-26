"use client";

import React, { useMemo } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface StackPoint {
  label?: string;
  text: string;
}

function parseDescriptionToStack(description: string): StackPoint[] {
  const rawLines = description
    .split(/\r?\n+/)
    .map((line) => line.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, "").trim())
    .filter(Boolean);

  const items =
    rawLines.length === 1
      ? rawLines[0]
          .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
          .map((s) => s.trim())
          .filter(Boolean)
      : rawLines;

  return items.map((item) => {
    const colonIdx = item.indexOf(":");
    if (colonIdx > 0 && colonIdx <= 32 && !item.slice(0, colonIdx).includes("http")) {
      const label = item.slice(0, colonIdx).trim();
      const rest = item.slice(colonIdx + 1).trim();
      if (label && rest) {
        return { label, text: rest };
      }
    }
    return { text: item };
  });
}

export function ProductDescriptionStack({
  description,
  compact = false,
  className,
}: {
  description: string | null | undefined;
  compact?: boolean;
  className?: string;
}) {
  const points = useMemo(
    () => (description ? parseDescriptionToStack(description) : []),
    [description]
  );

  if (points.length === 0) return null;

  return (
    <ul
      aria-label="Product highlights"
      className={cn("flex flex-col gap-2", className)}
    >
      {points.map((pt, idx) => (
        <li
          key={`${idx}-${pt.text.slice(0, 24)}`}
          className={cn(
            "flex items-start gap-2.5 rounded-[12px] border border-[var(--border-soft)] bg-[var(--surface-alt)]",
            compact ? "px-3 py-2 text-12" : "px-3.5 py-2.5 text-13"
          )}
        >
          <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
            <Check size={11} strokeWidth={2.5} aria-hidden="true" />
          </span>
          <span className="leading-snug text-[var(--ink)]">
            {pt.label && (
              <strong className="mr-1.5 font-semibold text-[var(--ink)]">
                {pt.label}:
              </strong>
            )}
            <span className="text-[var(--ink-muted-80)]">{pt.text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
