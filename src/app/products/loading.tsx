import { PremiumStoreLoader } from "@/components/ui/premium-loader";
import { Skeleton, SkeletonProductGrid } from "@/components/ui/skeleton";

export default function ProductsLoading() {
  return (
    <div className="min-h-screen bg-[var(--surface)] animate-fade-in">
      <div className="h-14 border-b border-[var(--border-soft)]" />
      <div className="mx-auto max-w-page px-4 py-8 md:px-6 md:py-10 lg:px-8 space-y-6">
        <PremiumStoreLoader
          compact
          messages={[
            "Loading stainless steel hardware catalog...",
            "Preparing live MOQ & volume slab prices...",
          ]}
        />
        <div className="flex gap-2 overflow-hidden">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-28 shrink-0 rounded-full" />
          ))}
        </div>
        <div className="flex gap-8">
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
