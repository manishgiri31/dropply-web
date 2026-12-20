import {
  Clock,
  Check,
  CheckCheck,
  X,
  AlertTriangle,
  Truck,
  Package,
  Send,
  Pause,
  Ban,
  Circle,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { statusMeta, type StatusDomain, type StatusIcon } from "@/lib/status";

const ICONS: Record<StatusIcon, LucideIcon> = {
  clock: Clock,
  check: Check,
  checkCheck: CheckCheck,
  x: X,
  alert: AlertTriangle,
  truck: Truck,
  package: Package,
  send: Send,
  pause: Pause,
  ban: Ban,
  circle: Circle,
  dot: Circle,
  refresh: RefreshCw,
};

export interface StatusBadgeProps {
  domain: StatusDomain;
  value?: string | null;
  status?: string | null;
  iconless?: boolean;
  className?: string;
}

export function StatusBadge({
  domain,
  value,
  status,
  iconless,
  className,
}: StatusBadgeProps) {
  const meta = statusMeta(domain, value ?? status);
  const Icon = ICONS[meta.icon as StatusIcon] ?? ICONS.circle;
  const isDot = meta.icon === "dot";

  return (
    <span
      data-tone={meta.tone}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm border px-2 py-[3px]",
        "text-12 font-semibold whitespace-nowrap",
        "text-[var(--tone-fg)] bg-[var(--tone-bg)] border-[var(--tone-bd)]",
        className
      )}
    >
      {!iconless &&
        (isDot ? (
          <span
            className={cn(
              "size-1.5 rounded-full bg-[var(--tone-fg)]",
              meta.pulse && "animate-pulse-red"
            )}
            aria-hidden
          />
        ) : (
          <Icon
            size={11}
            aria-hidden
            className={cn(meta.pulse && "animate-pulse-red")}
          />
        ))}
      {meta.label}
    </span>
  );
}
