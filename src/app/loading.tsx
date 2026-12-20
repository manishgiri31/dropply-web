import { Spinner } from "@/components/ui/spinner";

export default function GlobalLoading() {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3 text-neutral-500">
      <Spinner className="h-7 w-7 text-neutral-900" />
      <p className="text-xs font-mono uppercase tracking-[0.14em]">
        Loading Dropply Trade Catalog...
      </p>
    </div>
  );
}
