import { cn } from "@/lib/utils";

/** Strictly flat skeleton placeholders (zero gradients). */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("skeleton bg-[var(--surface-alt)] rounded-sm", className)}
    />
  );
}

export function SkeletonText({ className }: { className?: string }) {
  return <Skeleton className={cn("h-4 w-full", className)} />;
}

export function SkeletonTable({
  rows = 5,
  cols = 4,
  className,
}: {
  rows?: number;
  cols?: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--surface)]",
        className
      )}
    >
      {Array.from({ length: rows }).map((_, r) => (
        <div
          key={r}
          className="flex items-center gap-4 border-b border-[var(--border-soft)] px-4 py-3.5 last:border-0"
        >
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Layout-matched skeleton for StoreProductCard. */
export function SkeletonProductCard({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex h-full flex-col rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5",
        className
      )}
    >
      <Skeleton className="aspect-square w-full rounded-sm" />
      <div className="mt-4 flex items-center justify-between gap-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-5 w-14 rounded-full" />
      </div>
      <Skeleton className="mt-2.5 h-5 w-5/6" />
      <Skeleton className="mt-1.5 h-5 w-2/3" />
      <Skeleton className="mt-2 h-3 w-1/2" />
      <div className="mt-auto border-t border-[var(--border-soft)] pt-3.5 mt-4 flex items-center justify-between">
        <div className="space-y-1.5">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-3 w-20" />
        </div>
        <Skeleton className="h-4 w-12" />
      </div>
    </div>
  );
}

export function SkeletonProductGrid({
  count = 8,
  colsClass = "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
}: {
  count?: number;
  colsClass?: string;
}) {
  return (
    <div className={cn("grid gap-5", colsClass)}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonProductCard key={i} />
      ))}
    </div>
  );
}

export function SkeletonCategoryGrid({ count = 5 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="flex flex-col justify-between rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5"
        >
          <div>
            <div className="flex items-center justify-between">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-9 w-9 rounded-full" />
            </div>
            <Skeleton className="mt-5 h-5 w-3/4" />
            <Skeleton className="mt-2 h-3.5 w-full" />
            <Skeleton className="mt-1.5 h-3.5 w-4/5" />
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-[var(--border-soft)] pt-3">
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-3 w-14" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonPdp() {
  return (
    <div className="mx-auto w-full max-w-page px-4 py-8 md:px-6 md:py-10 lg:px-8">
      <Skeleton className="mb-6 h-3.5 w-56" />
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <Skeleton className="aspect-square w-full rounded-[18px]" />
          <div className="mt-4 flex gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-20 rounded-[12px]" />
            ))}
          </div>
        </div>
        <div className="lg:col-span-6 space-y-4">
          <div className="flex gap-2">
            <Skeleton className="h-6 w-28 rounded-full" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
          <Skeleton className="h-9 w-4/5" />
          <Skeleton className="h-5 w-1/2" />
          <div className="space-y-2 pt-2">
            <Skeleton className="h-10 w-full rounded-[12px]" />
            <Skeleton className="h-10 w-full rounded-[12px]" />
            <Skeleton className="h-10 w-5/6 rounded-[12px]" />
          </div>
          <Skeleton className="h-28 w-full rounded-[18px]" />
          <Skeleton className="h-36 w-full rounded-[18px]" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonPortal() {
  return (
    <div className="mx-auto w-full max-w-page px-4 py-8 md:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-8 w-64" />
        </div>
        <Skeleton className="h-10 w-36 rounded-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-[18px]" />
        ))}
      </div>
      <SkeletonTable rows={6} cols={4} />
    </div>
  );
}
