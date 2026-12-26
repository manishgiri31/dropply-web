import { Skeleton, SkeletonCategoryGrid } from "@/components/ui/skeleton";

export default function CategoriesLoading() {
  return (
    <div className="min-h-screen bg-[var(--surface)]">
      <div className="h-14 border-b border-[var(--border-soft)]" />
      <div className="mx-auto max-w-page px-4 py-10 md:px-6 lg:px-8 space-y-6">
        <Skeleton className="h-3.5 w-36" />
        <Skeleton className="h-9 w-64" />
        <SkeletonCategoryGrid count={5} />
      </div>
    </div>
  );
}
