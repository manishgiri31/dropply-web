import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center py-16 px-6",
        "bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-[18px]",
        className
      )}
    >
      {Icon && (
        <div className="w-12 h-12 rounded-sm bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center mb-4">
          <Icon size={22} className="text-[var(--text-muted)]" />
        </div>
      )}
      <h3 className="text-[var(--text-primary)] font-semibold text-base mb-1">
        {title}
      </h3>
      {description && (
        <p className="text-[var(--text-muted)] text-sm max-w-sm mb-4">
          {description}
        </p>
      )}
      {action}
    </div>
  );
}
