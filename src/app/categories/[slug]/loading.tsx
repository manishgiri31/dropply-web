import { PremiumStoreLoader } from "@/components/ui/premium-loader";
import { Skeleton, SkeletonProductGrid } from "@/components/ui/skeleton";

export default function CategoryDetailLoading() {
  return (
    <div className="min-h-screen bg-[var(--surface)] animate-fade-in">
      <div className="h-14 border-b border-[var(--border-soft)]" />
      <div className="mx-auto max-w-page px-4 py-8 md:px-6 md:py-10 lg:px-8 space-y-6">
        <PremiumStoreLoader
          compact
          messages={["Loading segment products & pricing..."]}
        />
        <Skeleton className="h-10 w-72" />
        <SkeletonProductGrid count={8} />
      </div>
    </div>
  );
}
