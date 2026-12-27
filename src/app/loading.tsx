import { PremiumStoreLoader } from "@/components/ui/premium-loader";
import {
  Skeleton,
  SkeletonCategoryGrid,
  SkeletonProductGrid,
} from "@/components/ui/skeleton";

export default function GlobalLoading() {
  return (
    <div className="min-h-screen bg-[var(--surface)] animate-fade-in">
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

      {/* Branded Customer-Facing Status Strip */}
      <div className="mx-auto max-w-page px-4 pt-6 md:px-6 lg:px-8">
        <PremiumStoreLoader compact />
      </div>

      {/* Segments + Products Shimmer Preview */}
      <div className="mx-auto max-w-page px-4 py-8 md:px-6 lg:px-8 space-y-12">
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <SkeletonCategoryGrid count={5} />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-8 w-56" />
          <SkeletonProductGrid count={8} />
        </div>
      </div>
    </div>
  );
}
