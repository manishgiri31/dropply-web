import * as React from "react";
import { cn } from "@/lib/utils";

export function Eyebrow({
  children,
  index,
  className,
}: {
  children: React.ReactNode;
  index?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 text-14 font-semibold text-[var(--accent-text)]",
        className
      )}
    >
      {index && <span className="tnum">{index}</span>}
      <span>{children}</span>
    </div>
  );
}

export interface SpecRow {
  label: string;
  value: React.ReactNode;
  unit?: string;
  note?: string;
}

export function SpecTable({
  rows,
  dense,
  className,
}: {
  rows: SpecRow[];
  dense?: boolean;
  className?: string;
}) {
  return (
    <dl className={cn("divide-y divide-[var(--border-subtle)]", className)}>
      {rows.map((row, i) => (
        <div
          key={i}
          className={cn(
            "flex flex-wrap items-baseline gap-x-3",
            dense ? "py-1.5" : "py-2.5"
          )}
        >
          <dt className="flex-shrink-0 text-xs text-[var(--text-muted)]">
            {row.label}
          </dt>
          <span
            aria-hidden
            className="flex-1 border-b border-dotted border-[var(--rule)] translate-y-[-3px]"
          />
          <dd className="tnum flex-shrink-0 text-right text-xs font-semibold text-[var(--text-primary)]">
            {row.value}
            {row.unit && (
              <span className="ml-0.5 font-normal text-[var(--text-muted)]">
                {row.unit}
              </span>
            )}
          </dd>
          {row.note && (
            <span className="basis-full text-12 text-[var(--text-faint)]">
              {row.note}
            </span>
          )}
        </div>
      ))}
    </dl>
  );
}

export function TechnicalLabel({
  children,
  invert,
  className,
}: {
  children: React.ReactNode;
  invert?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap px-2 py-1 font-mono text-12 font-medium",
        invert
          ? "bg-black/45 text-white backdrop-blur-sm"
          : "border border-[var(--line)] bg-[var(--card)] text-[var(--muted)]",
        className
      )}
    >
      {children}
    </span>
  );
}
