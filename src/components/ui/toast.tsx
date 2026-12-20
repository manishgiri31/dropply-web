"use client";

import * as React from "react";
import * as ToastPrimitive from "@radix-ui/react-toast";
import {
  X,
  CheckCircle2,
  AlertTriangle,
  Info,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Tone } from "@/lib/status";

export interface ToastOptions {
  title: string;
  description?: string;
  tone?: Tone;
  duration?: number;
}
interface ToastItem extends ToastOptions {
  id: string;
}

let listeners: Array<(items: ToastItem[]) => void> = [];
let items: ToastItem[] = [];

function emit() {
  listeners.forEach((l) => l(items));
}

export function toast(options: ToastOptions) {
  const id = Math.random().toString(36).slice(2);
  items = [...items, { id, duration: 4500, tone: "neutral", ...options }];
  emit();
  return id;
}

toast.success = (title: string, description?: string) =>
  toast({ title, description, tone: "ok" });
toast.error = (title: string, description?: string) =>
  toast({ title, description, tone: "danger" });
toast.warning = (title: string, description?: string) =>
  toast({ title, description, tone: "warn" });
toast.info = (title: string, description?: string) =>
  toast({ title, description, tone: "info" });

function dismiss(id: string) {
  items = items.filter((t) => t.id !== id);
  emit();
}

export function useToast() {
  const [state, setState] = React.useState<ToastItem[]>(items);
  React.useEffect(() => {
    listeners.push(setState);
    return () => {
      listeners = listeners.filter((l) => l !== setState);
    };
  }, []);
  return { toasts: state, dismiss };
}

const TONE_ICON: Record<Tone, LucideIcon> = {
  neutral: Info,
  info: Info,
  progress: Info,
  ok: CheckCircle2,
  warn: AlertTriangle,
  danger: XCircle,
};

/** Flat hairline Toast — zero drop-shadow, zero blur. */
export function Toaster() {
  const { toasts, dismiss: removeToast } = useToast();

  return (
    <ToastPrimitive.Provider swipeDirection="right">
      {toasts.map(({ id, title, description, tone = "neutral", duration }) => {
        const Icon = TONE_ICON[tone];
        return (
          <ToastPrimitive.Root
            key={id}
            duration={duration}
            onOpenChange={(open) => !open && removeToast(id)}
            data-tone={tone}
            className={cn(
              "flex items-start gap-3 rounded-md border border-[var(--border)] bg-white p-4 shadow-none",
              "data-[state=open]:animate-slide-in-right data-[swipe=end]:animate-fade-in"
            )}
          >
            <span className="mt-0.5 flex-shrink-0 text-[var(--tone-fg)]">
              <Icon size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <ToastPrimitive.Title className="text-14 font-semibold text-[var(--ink)]">
                {title}
              </ToastPrimitive.Title>
              {description && (
                <ToastPrimitive.Description className="mt-0.5 text-12 text-[var(--muted)]">
                  {description}
                </ToastPrimitive.Description>
              )}
            </div>
            <ToastPrimitive.Close
              aria-label="Dismiss notification"
              className="flex-shrink-0 rounded-full p-1 text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-alt)] hover:text-[var(--ink)]"
            >
              <X size={14} />
            </ToastPrimitive.Close>
          </ToastPrimitive.Root>
        );
      })}
      <ToastPrimitive.Viewport
        className="fixed bottom-0 right-0 z-[100] flex w-full max-w-sm flex-col gap-2 p-4 outline-none"
      />
    </ToastPrimitive.Provider>
  );
}
