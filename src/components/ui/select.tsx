import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
  containerClassName?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, containerClassName, invalid, children, ...props }, ref) => (
    <div className={cn("relative w-full", containerClassName)}>
      <select
        ref={ref}
        aria-invalid={invalid || props["aria-invalid"] || undefined}
        className={cn(
          "h-11 w-full appearance-none rounded-md border bg-[var(--input-bg)] border-[var(--border)] " +
            "pl-3.5 pr-10 text-14 text-[var(--ink)] transition-colors duration-[var(--dur-1)] outline-none " +
            "focus:border-[var(--focus-ring)] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--focus-ring)] " +
            "disabled:opacity-45 disabled:cursor-not-allowed disabled:bg-[var(--surface-alt)]",
          invalid &&
            "border-[var(--sig-danger-fg)] focus:border-[var(--sig-danger-fg)] focus-visible:outline-[var(--sig-danger-fg)]",
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        size={15}
        aria-hidden="true"
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]"
      />
    </div>
  )
);
Select.displayName = "Select";
