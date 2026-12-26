import { Skeleton, SkeletonProductGrid } from "@/components/ui/skeleton";

export default function SearchLoading() {
  return (
    <div className="min-h-screen bg-[var(--surface)]">
      <div className="h-14 border-b border-[var(--border-soft)]" />
      <div className="mx-auto max-w-page px-4 py-10 md:px-6 lg:px-8 space-y-5">
        <Skeleton className="h-3.5 w-32" />
        <Skeleton className="h-8 w-80 max-w-full" />
        <Skeleton className="h-11 max-w-xl rounded-full" />
        <SkeletonProductGrid count={8} />
      </div>
    </div>
  );
}
