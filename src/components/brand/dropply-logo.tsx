import Image from "next/image";
import { cn } from "@/lib/utils";

interface DropplyLogoProps {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  inverted?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { box: "h-7 w-7", px: 28, text: "text-17" },
  md: { box: "h-8 w-8", px: 32, text: "text-[18px]" },
  lg: { box: "h-9 w-9", px: 36, text: "text-21" },
};

export function DropplyLogo({
  size = "sm",
  showWordmark = true,
  inverted = false,
  className,
}: DropplyLogoProps) {
  const s = SIZE_MAP[size];

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "relative flex flex-shrink-0 items-center justify-center overflow-hidden rounded-sm border bg-white",
          inverted ? "border-white/20" : "border-[var(--border)]",
          s.box
        )}
      >
        <Image
          src="/images/dropply-logo.png"
          alt="Dropply Enterprises logo"
          width={s.px}
          height={s.px}
          priority
          className="h-full w-full object-contain p-0.5"
        />
      </span>
      {showWordmark && (
        <span
          className={cn(
            "font-semibold tracking-[-0.025em]",
            inverted ? "text-white" : "text-[var(--ink)]",
            s.text
          )}
        >
          Dropply
          <span className={inverted ? "text-[var(--accent-on-dark)]" : "text-[var(--accent)]"}>
            .
          </span>
        </span>
      )}
    </span>
  );
}
