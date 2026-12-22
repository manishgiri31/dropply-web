"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  RotateCcw,
} from "lucide-react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SearchInput } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "@/components/ui/toast";
import { EASE_EXPO, SPRING_SNAPPY } from "@/lib/motion";
import { formatDate } from "@/lib/utils";

interface NotificationRow {
  id: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

function getSafeSupplierLink(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.startsWith("/supplier")) return trimmed;
  return null;
}

function getDateBucket(iso: string): "Today" | "Yesterday" | "Earlier" {
  const date = new Date(iso);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const ts = date.getTime();
  if (ts >= startOfToday) return "Today";
  if (ts >= startOfYesterday) return "Yesterday";
  return "Earlier";
}

export default function SupplierNotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [filter, setFilter] = useState<"ALL" | "UNREAD">("ALL");
  const [query, setQuery] = useState("");
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await fetch("/api/supplier/notifications", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login?next=/supplier/notifications");
        return;
      }
      if (!res.ok) {
        setLoadError(true);
        return;
      }
      const d = await res.json();
      setNotifications(d.notifications || []);
      setUnreadCount(d.unreadCount ?? 0);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  async function markOneRead(id: string) {
    if (markingId) return;
    setMarkingId(id);
    try {
      const res = await fetch("/api/supplier/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        toast.error("Update failed", "Could not mark notification as read.");
        return;
      }
      const d = await res.json();
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount(d.unreadCount ?? 0);
    } catch {
      toast.error("Network error", "Could not update notification.");
    } finally {
      setMarkingId(null);
    }
  }

  async function markAllRead() {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      const res = await fetch("/api/supplier/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
      if (!res.ok) {
        toast.error("Update failed", "Could not mark all notifications as read.");
        return;
      }
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success("All caught up", "All notifications marked as read.");
    } catch {
      toast.error("Network error", "Could not mark notifications as read.");
    } finally {
      setMarkingAll(false);
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notifications.filter((n) => {
      if (filter === "UNREAD" && n.isRead) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.message.toLowerCase().includes(q)
      );
    });
  }, [notifications, filter, query]);

  const grouped = useMemo(() => {
    const buckets: Record<"Today" | "Yesterday" | "Earlier", NotificationRow[]> = {
      Today: [],
      Yesterday: [],
      Earlier: [],
    };
    for (const n of filtered) {
      buckets[getDateBucket(n.createdAt)].push(n);
    }
    return (["Today", "Yesterday", "Earlier"] as const)
      .map((label) => ({ label, items: buckets[label] }))
      .filter((g) => g.items.length > 0);
  }, [filtered]);

  return (
    <SupplierShell activeKey="notifications">
      <PageHeader
        title="Notifications & Alerts"
        description={`Stay updated on sub-order dispatches, KYC verification, and ledger settlements (${unreadCount} unread).`}
        actions={
          unreadCount > 0 ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={markingAll}
              onClick={markAllRead}
            >
              <CheckCheck size={14} /> Mark All as Read
            </Button>
          ) : null
        }
      />

      {!loading && !loadError && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {(["ALL", "UNREAD"] as const).map((f) => {
              const active = filter === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`relative rounded-pill border px-4 py-1.5 text-12 font-semibold transition-colors ${
                    active
                      ? "border-[var(--accent)] text-white"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted-80)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sup-notif-filter"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-pill bg-[var(--accent)]"
                    />
                  )}
                  <span className="relative z-10">
                    {f === "ALL" ? `All (${notifications.length})` : `Unread (${unreadCount})`}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="w-full sm:w-72">
            <SearchInput
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notifications..."
            />
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-[16px]" />
          ))}
        </div>
      ) : loadError ? (
        <EmptyState
          icon={RotateCcw}
          title="Could not load notifications"
          description="There was a temporary issue loading your supplier notifications."
          action={
            <Button variant="primary" onClick={loadNotifications}>
              Retry
            </Button>
          }
        />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="Account verification updates, new buyer sub-orders, and payout settlements will appear here."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CheckCheck}
          title={filter === "UNREAD" ? "No unread notifications" : "No matching notifications"}
          description={
            filter === "UNREAD"
              ? "You're all caught up on your supplier alerts."
              : "Try clearing your search filter."
          }
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setFilter("ALL");
                setQuery("");
              }}
            >
              Show All Notifications
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {grouped.map((group) => (
            <section key={group.label} className="space-y-3">
              <h2 className="font-mono text-12 font-semibold uppercase tracking-wider text-[var(--muted)]">
                {group.label}
              </h2>
              <div className="space-y-3">
                {group.items.map((item, idx) => {
                  const safeLink = getSafeSupplierLink(item.link);
                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.25,
                        delay: Math.min(idx * 0.03, 0.2),
                        ease: EASE_EXPO,
                      }}
                    >
                      <Card
                        className={`bg-[var(--surface)] p-5 transition-colors ${
                          !item.isRead ? "border-[var(--accent)]/60" : ""
                        }`}
                      >
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge
                                variant="tone"
                                tone={item.isRead ? "neutral" : "info"}
                              >
                                {item.isRead ? "Read" : "Unread"}
                              </Badge>
                              <h3 className="text-15 font-semibold text-[var(--ink)]">
                                {item.title}
                              </h3>
                            </div>
                            <p className="mt-1.5 text-13 leading-relaxed text-[var(--muted)]">
                              {item.message}
                            </p>
                            <p className="mt-2 font-mono text-11 text-[var(--muted)]">
                              {formatDate(item.createdAt)}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            {!item.isRead && (
                              <Button
                                type="button"
                                size="xs"
                                variant="secondary"
                                loading={markingId === item.id}
                                onClick={() => markOneRead(item.id)}
                              >
                                <Check size={12} /> Mark Read
                              </Button>
                            )}
                            {safeLink && (
                              <Button asChild size="xs" variant="primary">
                                <Link href={safeLink}>
                                  Open <ArrowRight size={12} />
                                </Link>
                              </Button>
                            )}
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </SupplierShell>
  );
}
