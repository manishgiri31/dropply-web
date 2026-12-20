import * as React from "react";
import { cn } from "@/lib/utils";
import { Input, Textarea } from "./input";
import { Select } from "./select";

export { Input, Textarea, Select };

export function Checkbox({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type="checkbox"
      className={cn(
        "h-4 w-4 rounded-xs border border-[var(--border-strong)] bg-white",
        "accent-[var(--accent)] cursor-pointer",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]",
        className
      )}
      {...props}
    />
  );
}

export function Label({
  className,
  required,
  children,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }) {
  return (
    <label
      className={cn(
        "mb-1.5 block text-12 font-semibold text-[var(--ink-muted-80)]",
        className
      )}
      {...props}
    >
      {children}
      {required && <span className="ml-0.5 text-[var(--sig-danger-fg)]">*</span>}
    </label>
  );
}

export function Field({
  label,
  name,
  required,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  name: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactElement<{
    id?: string;
    "aria-invalid"?: boolean;
    invalid?: boolean;
  }>;
  className?: string;
}) {
  const control = React.cloneElement(children, {
    id: name,
    "aria-invalid": !!error,
    invalid: !!error,
  });

  return (
    <div className={className}>
      <Label htmlFor={name} required={required}>
        {label}
      </Label>
      {control}
      {error ? (
        <p className="mt-1.5 text-12 font-semibold text-[var(--sig-danger-fg)]">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-12 text-[var(--muted)]">{hint}</p>
      ) : null}
    </div>
  );
}
