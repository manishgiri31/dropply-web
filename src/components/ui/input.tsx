import * as React from "react";
import { Eye, EyeOff, Search } from "lucide-react";
import { cn } from "@/lib/utils";

const inputBase =
  "w-full border bg-[var(--input-bg)] border-[var(--border)] px-3.5 py-2.5 text-14 " +
  "text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-colors duration-[var(--dur-1)] " +
  "outline-none focus:border-[var(--focus-ring)] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--focus-ring)] " +
  "disabled:opacity-45 disabled:cursor-not-allowed disabled:bg-[var(--surface-alt)]";

const inputError =
  "border-[var(--sig-danger-fg)] focus:border-[var(--sig-danger-fg)] focus-visible:outline-[var(--sig-danger-fg)]";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, invalid, type = "text", ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      aria-invalid={invalid || props["aria-invalid"] || undefined}
      className={cn(inputBase, "h-11 rounded-md", invalid && inputError, className)}
      {...props}
    />
  )
);
Input.displayName = "Input";

export interface PasswordInputProps extends Omit<InputProps, "type"> {
  containerClassName?: string;
}

export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className, containerClassName, invalid, ...props }, ref) => {
    const [visible, setVisible] = React.useState(false);

    return (
      <div className={cn("relative w-full", containerClassName)}>
        <input
          ref={ref}
          type={visible ? "text" : "password"}
          aria-invalid={invalid || props["aria-invalid"] || undefined}
          className={cn(inputBase, "h-11 rounded-md pr-11", invalid && inputError, className)}
          {...props}
        />
        <button
          type="button"
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setVisible((v) => !v)}
          className="absolute right-2 top-1/2 z-10 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-alt)] hover:text-[var(--ink)]"
        >
          {visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
        </button>
      </div>
    );
  }
);
PasswordInput.displayName = "PasswordInput";

export interface SearchInputProps extends Omit<InputProps, "type"> {
  containerClassName?: string;
}

/** Pill-shaped flat search input per DESIGN.md (`search-input`). */
export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  ({ className, containerClassName, invalid, ...props }, ref) => (
    <div className={cn("relative w-full", containerClassName)}>
      <Search
        size={14}
        aria-hidden="true"
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]"
      />
      <input
        ref={ref}
        type="search"
        aria-invalid={invalid || props["aria-invalid"] || undefined}
        className={cn(
          inputBase,
          "h-11 rounded-pill pl-10 pr-5 text-17",
          invalid && inputError,
          className
        )}
        {...props}
      />
    </div>
  )
);
SearchInput.displayName = "SearchInput";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, invalid, ...props }, ref) => (
    <textarea
      ref={ref}
      aria-invalid={invalid || props["aria-invalid"] || undefined}
      className={cn(
        inputBase,
        "min-h-[104px] rounded-md resize-y",
        invalid && inputError,
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = "Textarea";
