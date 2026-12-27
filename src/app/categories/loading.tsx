import { PremiumStoreLoader } from "@/components/ui/premium-loader";
import { Skeleton, SkeletonCategoryGrid } from "@/components/ui/skeleton";

export default function CategoriesLoading() {
  return (
    <div className="min-h-screen bg-[var(--surface)] animate-fade-in">
      <div className="h-14 border-b border-[var(--border-soft)]" />
      <div className="mx-auto max-w-page px-4 py-10 md:px-6 lg:px-8 space-y-6">
        <PremiumStoreLoader
          compact
          messages={["Loading product segments & finishes..."]}
        />
        <Skeleton className="h-9 w-64" />
        <SkeletonCategoryGrid count={5} />
      </div>
    </div>
  );
}
