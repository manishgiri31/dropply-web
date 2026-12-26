import { SkeletonPortal } from "@/components/ui/skeleton";

export default function BuyerLoading() {
  return (
    <div className="min-h-screen bg-[var(--surface)]">
      <SkeletonPortal />
    </div>
  );
}
