"use client";

import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (code: string) => void;
  disabled?: boolean;
  error?: boolean;
  shakeKey?: number;
  autoFocus?: boolean;
}

const LENGTH = 6;

/**
 * 6-Digit Flat Hairline OTP Input:
 * - Paste full 6-digit code
 * - Auto-advance on typing, Backspace jump, Arrow Left/Right navigation
 * - autocomplete="one-time-code" & inputMode="numeric" for mobile SMS autofill
 * - Auto-submits automatically when 6th digit is filled
 */
export function OtpInput({
  value,
  onChange,
  onComplete,
  disabled = false,
  error = false,
  shakeKey = 0,
  autoFocus = true,
}: OtpInputProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: LENGTH }, (_, i) => value[i] ?? "");
  const submittedRef = useRef<string>("");

  useEffect(() => {
    if (autoFocus && !disabled) {
      refs.current[0]?.focus();
    }
  }, [autoFocus, disabled]);

  useEffect(() => {
    if (error && shakeKey > 0) {
      submittedRef.current = "";
      refs.current[0]?.focus();
    }
  }, [error, shakeKey]);

  function emit(next: string) {
    const clean = next.replace(/\D/g, "").slice(0, LENGTH);
    onChange(clean);
    if (clean.length === LENGTH && clean !== submittedRef.current) {
      submittedRef.current = clean;
      onComplete?.(clean);
    } else if (clean.length < LENGTH) {
      submittedRef.current = "";
    }
  }

  function handleChange(idx: number, raw: string) {
    const numeric = raw.replace(/\D/g, "");
    if (!numeric) {
      const next = digits.slice();
      next[idx] = "";
      emit(next.join(""));
      return;
    }

    // Handle SMS autofill / multi-digit paste inside a single box
    if (numeric.length > 1) {
      const merged = numeric.slice(0, LENGTH);
      emit(merged);
      const focusIdx = Math.min(merged.length, LENGTH - 1);
      refs.current[focusIdx]?.focus();
      return;
    }

    const next = digits.slice();
    next[idx] = numeric;
    emit(next.join(""));
    if (idx < LENGTH - 1) {
      refs.current[idx + 1]?.focus();
    }
  }

  function handleKeyDown(idx: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace") {
      if (digits[idx]) {
        const next = digits.slice();
        next[idx] = "";
        emit(next.join(""));
        return;
      }
      if (idx > 0) {
        e.preventDefault();
        const next = digits.slice();
        next[idx - 1] = "";
        emit(next.join(""));
        refs.current[idx - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && idx > 0) {
      e.preventDefault();
      refs.current[idx - 1]?.focus();
    } else if (e.key === "ArrowRight" && idx < LENGTH - 1) {
      e.preventDefault();
      refs.current[idx + 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, LENGTH);
    if (!pasted) return;
    emit(pasted);
    const focusIdx = Math.min(pasted.length, LENGTH - 1);
    refs.current[focusIdx]?.focus();
  }

  return (
    <div
      key={shakeKey}
      role="group"
      aria-label="6-digit verification code"
      className={cn(
        "flex items-center justify-between gap-2 sm:gap-2.5",
        error && shakeKey > 0 && "animate-shake"
      )}
    >
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            refs.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={idx === 0 ? "one-time-code" : "off"}
          maxLength={idx === 0 ? LENGTH : 1}
          disabled={disabled}
          value={digit}
          onChange={(e) => handleChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.currentTarget.select()}
          aria-label={`Digit ${idx + 1}`}
          aria-invalid={error || undefined}
          className={cn(
            "h-14 w-full min-w-0 rounded-sm border bg-white text-center font-mono text-[22px] font-semibold text-[var(--ink)] outline-none transition-colors",
            error
              ? "border-[var(--sig-danger-fg)] focus:border-[var(--sig-danger-fg)] focus-visible:outline-2 focus-visible:outline-[var(--sig-danger-fg)]"
              : "border-[var(--border-strong)] focus:border-[#0071e3] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#0071e3]",
            "disabled:cursor-not-allowed disabled:bg-[var(--surface-alt)] disabled:opacity-50"
          )}
        />
      ))}
    </div>
  );
}
