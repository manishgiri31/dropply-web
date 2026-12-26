import { SkeletonPdp } from "@/components/ui/skeleton";

export default function ProductDetailLoading() {
  return (
    <div className="min-h-screen bg-[var(--surface)]">
      <div className="h-14 border-b border-[var(--border-soft)]" />
      <SkeletonPdp />
    </div>
  );
}
