import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import type { Tone } from "@/lib/status";

/**
 * DESIGN.md Utility Card:
 * Strictly flat surface, 1px crisp hairline border (#e0e0e0), 18px radius,
 * zero drop-shadow, generous internal padding (24px default).
 */
const cardVariants = cva(
  "relative bg-[var(--bg-card)] border border-[var(--border)] rounded-[18px] shadow-none",
  {
    variants: {
      surface: {
        default: "bg-[var(--surface)]",
        alt: "bg-[var(--surface-alt)] border-[var(--border-soft)]",
        pearl: "bg-[var(--surface-pearl)]",
        dark: "bg-[var(--surface-tile-1)] border-[#3a3a3d] text-white",
      },
      elevation: {
        flat: "shadow-none",
        raised: "shadow-none border-[var(--border-strong)]",
        overlay: "shadow-none border-[var(--border-strong)]",
      },
      edge: {
        none: "",
        accent: "border-[var(--accent)]",
        tone: "border-[var(--tone-bd)]",
      },
      interactive: {
        true: "transition-colors duration-[var(--dur-1)] hover:border-[var(--border-strong)]",
      },
      pad: {
        none: "p-0",
        sm: "p-4",
        md: "p-6",
        lg: "p-8",
      },
    },
    defaultVariants: {
      surface: "default",
      elevation: "flat",
      edge: "none",
      pad: "md",
    },
  }
);

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {
  tone?: Tone;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, surface, elevation, edge, interactive, pad, tone, ...props }, ref) => (
    <div
      ref={ref}
      data-tone={edge === "tone" ? tone ?? "neutral" : undefined}
      className={cn(cardVariants({ surface, elevation, edge, interactive, pad }), className)}
      {...props}
    />
  )
);
Card.displayName = "Card";

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("mb-4 flex items-center justify-between gap-4", className)}
      {...props}
    />
  );
}

export function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn("text-17 font-semibold tracking-body-tight text-[var(--ink)]", className)}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("mt-1 text-14 text-[var(--muted)]", className)}
      {...props}
    />
  );
}

export function CardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn(className)} {...props} />;
}

export function CardFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "mt-5 flex items-center justify-between gap-3 border-t border-[var(--border-soft)] pt-4",
        className
      )}
      {...props}
    />
  );
}

export function CardToolbar({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex items-center gap-2", className)} {...props} />;
}
