import { Skeleton, SkeletonProductGrid } from "@/components/ui/skeleton";

export default function ProductsLoading() {
  return (
    <div className="min-h-screen bg-[var(--surface)]">
      <div className="h-14 border-b border-[var(--border-soft)]" />
      <div className="mx-auto max-w-page px-4 py-8 md:px-6 md:py-10 lg:px-8">
        <Skeleton className="mb-6 h-3.5 w-36" />
        <div className="border-b border-[var(--border)] pb-6 space-y-4">
          <Skeleton className="h-3.5 w-40" />
          <Skeleton className="h-9 w-72" />
          <div className="flex gap-2 overflow-hidden">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-28 shrink-0 rounded-full" />
            ))}
          </div>
          <div className="flex gap-3">
            <Skeleton className="h-11 flex-1 rounded-full" />
            <Skeleton className="h-11 w-48 rounded-sm" />
          </div>
        </div>

        <div className="mt-8 flex gap-8">
          <aside className="hidden w-64 shrink-0 lg:block">
            <Skeleton className="h-[460px] w-full rounded-[18px]" />
          </aside>
          <div className="min-w-0 flex-1">
            <SkeletonProductGrid
              count={8}
              colsClass="grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
