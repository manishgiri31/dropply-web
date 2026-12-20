import * as React from "react";
import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "./card";
import { Numeral } from "./numeral";
import { SkeletonText } from "./skeleton";
import type { Tone } from "@/lib/status";

export interface StatCardProps {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  unit?: string;
  icon?: LucideIcon;
  href?: string;
  tone?: Tone;
  loading?: boolean;
  className?: string;
}

export function StatCard({
  label,
  value,
  sub,
  unit,
  icon: Icon,
  href,
  tone = "neutral",
  loading,
  className,
}: StatCardProps) {
  const content = (
    <>
      <div className="flex items-center justify-between mb-4">
        {Icon && (
          <div
            data-tone={tone}
            className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--tone-bg)]"
          >
            <Icon size={17} className="text-[var(--tone-fg)]" />
          </div>
        )}
        {href && (
          <ChevronRight
            size={14}
            className="text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors"
          />
        )}
      </div>

      {loading ? (
        <SkeletonText className="h-7 w-20 mb-2" />
      ) : (
        <div className="text-[28px] font-semibold leading-[1.1] tracking-[-0.015em] text-[var(--text-primary)] mb-1">
          <Numeral value={value} unit={unit} />
        </div>
      )}

      <div className="text-[var(--text-muted)] text-14">{label}</div>
      {sub && (
        <div className="mt-1 text-12 text-[var(--text-muted)]">{sub}</div>
      )}
    </>
  );

  const className_ = cn(
    "group relative bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-[18px] p-6",
    "transition-colors duration-[var(--dur-2)]",
    href && "hover:shadow-s2",
    className
  );

  if (href) {
    return (
      <Link href={href} className={className_}>
        {content}
      </Link>
    );
  }
  return <Card className={className_}>{content}</Card>;
}

export function StatGrid({
  cols = 4,
  className,
  children,
}: {
  cols?: 2 | 3 | 4;
  className?: string;
  children: React.ReactNode;
}) {
  const colsClass =
    cols === 2
      ? "lg:grid-cols-2"
      : cols === 3
        ? "lg:grid-cols-3"
        : "lg:grid-cols-4";
  return (
    <div className={cn("grid grid-cols-2 gap-4", colsClass, className)}>
      {children}
    </div>
  );
}
