import { Skeleton, SkeletonProductGrid } from "@/components/ui/skeleton";

export default function CategoryDetailLoading() {
  return (
    <div className="min-h-screen bg-[var(--surface)]">
      <div className="h-14 border-b border-[var(--border-soft)]" />
      <div className="mx-auto max-w-page px-4 py-8 md:px-6 md:py-10 lg:px-8 space-y-6">
        <Skeleton className="h-3.5 w-48" />
        <div className="border-b border-[var(--border)] pb-6 space-y-3">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-10 w-72" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <SkeletonProductGrid count={8} />
      </div>
    </div>
  );
}
