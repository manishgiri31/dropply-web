import { PremiumStoreLoader } from "@/components/ui/premium-loader";
import { SkeletonPdp } from "@/components/ui/skeleton";

export default function ProductDetailLoading() {
  return (
    <div className="min-h-screen bg-[var(--surface)] animate-fade-in">
      <div className="h-14 border-b border-[var(--border-soft)]" />
      <div className="mx-auto max-w-page px-4 pt-6 md:px-6 lg:px-8">
        <PremiumStoreLoader
          compact
          messages={[
            "Loading product specs & sizes...",
            "Fetching live MOQ & slab pricing...",
          ]}
        />
      </div>
      <SkeletonPdp />
    </div>
  );
}
