import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import type { Tone } from "@/lib/status";

export const badgeVariants = cva(
  "inline-flex items-center gap-1 whitespace-nowrap border font-semibold leading-none transition-colors",
  {
    variants: {
      variant: {
        neutral:
          "bg-[var(--surface-alt)] border-[var(--border)] text-[var(--ink-muted-80)]",
        accent:
          "bg-[var(--accent-soft)] border-[var(--accent-soft-border)] text-[var(--accent)]",
        dark:
          "bg-[var(--ink)] border-[var(--ink)] text-white",
        outline:
          "bg-transparent border-[var(--border-strong)] text-[var(--ink)]",
        tone:
          "bg-[var(--tone-bg)] border-[var(--tone-bd)] text-[var(--tone-fg)]",
      },
      shape: {
        pill: "rounded-pill px-2.5 py-1 text-12",
        rect: "rounded-xs px-2 py-1 text-10 tracking-wide uppercase",
      },
    },
    defaultVariants: {
      variant: "neutral",
      shape: "pill",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  tone?: Tone;
}

export function Badge({
  className,
  variant,
  shape,
  tone,
  ...props
}: BadgeProps) {
  const resolvedVariant = tone && !variant ? "tone" : variant;
  return (
    <span
      data-tone={resolvedVariant === "tone" ? tone ?? "neutral" : undefined}
      className={cn(badgeVariants({ variant: resolvedVariant, shape }), className)}
      {...props}
    />
  );
}
