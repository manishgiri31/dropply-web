import {
  Skeleton,
  SkeletonCategoryGrid,
  SkeletonProductGrid,
} from "@/components/ui/skeleton";

export default function GlobalLoading() {
  return (
    <div className="min-h-screen bg-[var(--surface)]">
      {/* Top Navbar Placeholder */}
      <div className="h-14 border-b border-[var(--border-soft)] bg-[var(--surface)]">
        <div className="mx-auto flex h-full max-w-page items-center justify-between px-4 md:px-6 lg:px-8">
          <Skeleton className="h-6 w-28" />
          <div className="hidden gap-6 md:flex">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-4 w-16" />
            ))}
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-9 rounded-full" />
            <Skeleton className="h-9 w-24 rounded-full" />
          </div>
        </div>
      </div>

      {/* Hero Skeleton */}
      <div className="border-b border-[var(--border-soft)] py-10 px-4 md:py-14 md:px-6 lg:px-8">
        <div className="mx-auto grid max-w-page items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <Skeleton className="h-3.5 w-48" />
            <Skeleton className="h-12 w-5/6" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-11 max-w-lg rounded-full" />
            <div className="flex gap-3 pt-1">
              <Skeleton className="h-11 w-40 rounded-full" />
              <Skeleton className="h-11 w-40 rounded-full" />
            </div>
          </div>
          <div className="lg:col-span-5">
            <Skeleton className="h-[290px] w-full rounded-[18px]" />
          </div>
        </div>
      </div>

      {/* Products Grid Skeleton */}
      <div className="mx-auto max-w-page px-4 py-14 md:px-6 lg:px-8 space-y-12">
        <div className="space-y-4">
          <Skeleton className="h-8 w-56" />
          <SkeletonProductGrid count={8} />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <SkeletonCategoryGrid count={5} />
        </div>
      </div>
    </div>
  );
}
