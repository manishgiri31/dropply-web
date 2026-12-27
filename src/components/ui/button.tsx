"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "./slot";
import { Spinner } from "./spinner";
import { cn } from "@/lib/utils";

/**
 * DESIGN.md Button System:
 * - Strictly flat (zero gradients, zero drop-shadow).
 * - Pill primary CTA in Action Blue (#0066cc), active scale(0.95), focus 2px #0071e3.
 * - Secondary outline pill (#0066cc border & text).
 * - Ghost flat button.
 */
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-pill font-normal " +
    "border transition-[background-color,border-color,color,transform] " +
    "duration-[var(--dur-1)] ease-[var(--ease-std)] active:scale-[0.95] " +
    "disabled:pointer-events-none disabled:opacity-40 " +
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] " +
    "[&_svg]:shrink-0 select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-[var(--accent)] border-[var(--accent)] text-white " +
          "hover:bg-[var(--accent-hover)] hover:border-[var(--accent-hover)] active:bg-[var(--accent-active)]",
        secondary:
          "bg-[var(--surface)] border-[var(--accent)] text-[var(--accent)] " +
          "hover:bg-[var(--accent-soft)]",
        outline:
          "bg-transparent border-[var(--accent)] text-[var(--accent)] " +
          "hover:bg-[var(--accent)] hover:text-white",
        ghost:
          "bg-transparent border-transparent text-[var(--ink)] " +
          "hover:bg-[var(--surface-alt)] hover:border-[var(--border)]",
        solid:
          "rounded-sm bg-[var(--ink)] border-[var(--ink)] text-[var(--surface)] " +
          "hover:opacity-90",
        pearl:
          "rounded-md bg-[var(--surface-pearl)] border-[var(--border-soft)] text-[var(--ink-muted-80)] " +
          "hover:bg-[var(--surface)] hover:border-[var(--border)]",
        danger:
          "bg-transparent border-[var(--sig-danger-bd)] text-[var(--sig-danger-fg)] " +
          "hover:bg-[var(--sig-danger-fg)] hover:border-[var(--sig-danger-fg)] hover:text-white",
        link:
          "border-transparent bg-transparent h-auto p-0 " +
          "text-[var(--accent-text)] underline-offset-4 hover:underline",
        /* Back-compatible alias mapped to Action Blue */
        brand:
          "bg-[var(--accent)] border-[var(--accent)] text-white " +
          "hover:bg-[var(--accent-hover)] hover:border-[var(--accent-hover)] active:bg-[var(--accent-active)]",
      },
      size: {
        xs: "h-7 px-3 text-12 [&_svg]:size-3",
        sm: "h-9 px-4 text-14 [&_svg]:size-3.5",
        md: "h-11 px-[22px] text-14 [&_svg]:size-4",
        lg: "h-12 px-7 text-17 [&_svg]:size-[18px]",
        hero: "h-[50px] px-7 text-[18px] font-light [&_svg]:size-[18px]",
        icon: "h-10 w-10 p-0 text-14 [&_svg]:size-4",
      },
      block: { true: "w-full" },
    },
    compoundVariants: [
      { variant: "link", class: "h-auto p-0 rounded-none [&_svg]:size-[1em]" },
    ],
    defaultVariants: { variant: "primary", size: "md" },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      block,
      asChild,
      loading,
      icon,
      iconRight,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const cls = cn(buttonVariants({ variant, size, block }), className);

    if (asChild) {
      return (
        <Slot ref={ref} className={cls} aria-busy={loading || undefined} {...props}>
          {children}
        </Slot>
      );
    }

    return (
      <button
        ref={ref}
        className={cls}
        aria-busy={loading || undefined}
        disabled={disabled || loading}
        {...props}
      >
        {loading ? <Spinner className="size-[1em]" /> : icon}
        {children}
        {!loading && iconRight}
      </button>
    );
  }
);
Button.displayName = "Button";

export function ButtonGroup({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "inline-flex [&>button]:rounded-none [&>a]:rounded-none " +
          "[&>*:first-child]:rounded-l-sm [&>*:last-child]:rounded-r-sm " +
          "[&>*:not(:first-child)]:-ml-px",
        className
      )}
    >
      {children}
    </div>
  );
}
