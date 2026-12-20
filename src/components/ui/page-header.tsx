import * as React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Eyebrow } from "./technical";

export interface Breadcrumb {
  label: string;
  href?: string;
}

export interface PageHeaderProps {
  title: string;
  eyebrow?: string;
  description?: React.ReactNode;
  breadcrumbs?: Breadcrumb[];
  actions?: React.ReactNode;
  meta?: React.ReactNode;
  rule?: boolean;
  className?: string;
}

export function PageHeader({
  title,
  eyebrow,
  description,
  breadcrumbs,
  actions,
  meta,
  rule = true,
  className,
}: PageHeaderProps) {
  return (
    <div className={cn("mb-8", rule && "pb-6 border-b border-[var(--border-subtle)]", className)}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav
          aria-label="Breadcrumb"
          className="mb-3 flex items-center gap-1.5 text-12 text-[var(--text-muted)]"
        >
          {breadcrumbs.map((b, i) => (
            <span key={i} className="flex items-center gap-1.5">
              {i > 0 && <ChevronRight size={12} className="opacity-50" aria-hidden />}
              {b.href ? (
                <Link
                  href={b.href}
                  className="hover:text-[var(--text-primary)] transition-colors"
                >
                  {b.label}
                </Link>
              ) : (
                <span className="text-[var(--text-secondary)]">{b.label}</span>
              )}
            </span>
          ))}
        </nav>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && <Eyebrow className="mb-2">{eyebrow}</Eyebrow>}
          <h1 className="text-[28px] font-semibold leading-[1.14] tracking-[-0.015em] text-[var(--text-primary)] md:text-[32px]">
            {title}
          </h1>
          {description && (
            <p className="mt-1.5 text-14 text-[var(--text-muted)] md:text-17">
              {description}
            </p>
          )}
          {meta && (
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
              {meta}
            </div>
          )}
        </div>
        {actions && (
          <div className="flex items-center gap-2 flex-shrink-0">{actions}</div>
        )}
      </div>
    </div>
  );
}
