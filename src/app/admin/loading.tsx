import { SkeletonPortal } from "@/components/ui/skeleton";

export default function AdminLoading() {
  return (
    <div className="min-h-screen bg-[var(--surface)]">
      <SkeletonPortal />
    </div>
  );
}
