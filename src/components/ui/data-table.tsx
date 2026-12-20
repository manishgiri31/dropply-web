"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { SkeletonTable } from "./skeleton";

const HIDE_BELOW_CLASS = {
  sm: "hidden sm:table-cell",
  md: "hidden md:table-cell",
  lg: "hidden lg:table-cell",
  xl: "hidden xl:table-cell",
} as const;

export interface Column {
  key: string;
  header: React.ReactNode;
  align?: "left" | "right" | "center";
  width?: string;
  hideBelow?: keyof typeof HIDE_BELOW_CLASS;
  numeric?: boolean;
  className?: string;
}

export interface DataTableRow {
  id: string;
  href?: string;
  cells: Record<string, React.ReactNode>;
  actions?: React.ReactNode;
}

export interface DataTableProps {
  columns: Column[];
  rows: DataTableRow[];
  loading?: boolean;
  skeletonRows?: number;
  empty?: React.ReactNode;
  onRowClick?: (id: string) => void;
  density?: "compact" | "normal";
  caption?: string;
  footer?: React.ReactNode;
  className?: string;
}

const alignClass = {
  left: "text-left",
  right: "text-right",
  center: "text-center",
} as const;

export function DataTable({
  columns,
  rows,
  loading,
  skeletonRows = 5,
  empty,
  onRowClick,
  density = "normal",
  caption,
  footer,
  className,
}: DataTableProps) {
  if (loading) {
    return (
      <SkeletonTable
        rows={skeletonRows}
        cols={columns.length}
        className={className}
      />
    );
  }

  if (rows.length === 0) {
    return (
      <div
        className={cn(
          "bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-[18px]",
          className
        )}
      >
        {empty ?? (
          <div className="py-16 text-center text-sm text-[var(--text-muted)]">
            No records found.
          </div>
        )}
      </div>
    );
  }

  const padY = density === "compact" ? "py-2.5" : "py-3.5";

  return (
    <div
      className={cn(
        "bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-[18px] overflow-hidden",
        className
      )}
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead className="bg-[var(--surface-2)] border-b border-[var(--border-subtle)]">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={cn(
                    "px-4 py-3 text-12 font-semibold text-[var(--text-muted)]",
                    alignClass[col.align ?? (col.numeric ? "right" : "left")],
                    col.hideBelow && HIDE_BELOW_CLASS[col.hideBelow],
                    col.className
                  )}
                  style={col.width ? { width: col.width } : undefined}
                >
                  {col.header}
                </th>
              ))}
              {rows.some((r) => r.actions) && (
                <th scope="col" className="w-px px-4 py-3" />
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {rows.map((row, i) => (
              <tr
                key={row.id}
                className={cn(
                  "relative transition-colors",
                  (row.href || onRowClick) &&
                    "hover:bg-[var(--bg-card-hover)] cursor-pointer"
                )}
                onClick={!row.href ? () => onRowClick?.(row.id) : undefined}
              >
                {columns.map((col, ci) => (
                  <td
                    key={col.key}
                    className={cn(
                      "px-4 relative",
                      padY,
                      alignClass[col.align ?? (col.numeric ? "right" : "left")],
                      col.numeric && "tnum",
                      col.hideBelow && HIDE_BELOW_CLASS[col.hideBelow],
                      col.className
                    )}
                  >
                    {row.href && ci === 0 && (
                      <Link
                        href={row.href}
                        className="absolute inset-0 z-0"
                        aria-label={`Open row ${i + 1}`}
                      />
                    )}
                    <span className="relative z-[1]">
                      {row.cells[col.key] ?? "—"}
                    </span>
                  </td>
                ))}
                {row.actions && (
                  <td
                    className="relative z-10 px-4 py-3 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {row.actions}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {footer && (
        <div className="border-t border-[var(--border-subtle)] px-4 py-3">
          {footer}
        </div>
      )}
    </div>
  );
}
