import { cn, formatCurrency } from "@/lib/utils";

export function Numeral({
  value,
  unit,
  className,
}: {
  value: React.ReactNode;
  unit?: string;
  className?: string;
}) {
  return (
    <span className={cn("tnum", className)}>
      {value}
      {unit && (
        <span className="ml-0.5 text-[0.85em] text-[var(--text-muted)]">
          {unit}
        </span>
      )}
    </span>
  );
}

export function Money({
  amount,
  className,
}: {
  amount: number;
  className?: string;
}) {
  return <Numeral value={formatCurrency(amount)} className={className} />;
}

export function PartNo({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("font-mono text-[0.95em] tracking-tight", className)}>
      {children}
    </span>
  );
}
