"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageSquare,
  Package,
  RotateCcw,
  Star,
} from "lucide-react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SearchInput } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { RevealSection } from "@/components/motion/creative-effects";
import { EASE_EXPO, SPRING_SNAPPY } from "@/lib/motion";
import { formatDate } from "@/lib/utils";

interface SupplierReviewItem {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  verifiedPurchase: boolean;
  isApproved: boolean;
  createdAt: string;
  authorName: string;
  product: {
    id: string;
    name: string;
    sku: string;
    slug: string;
    images: string[];
  };
}

interface ReviewSummary {
  totalReviews: number;
  approvedCount: number;
  pendingCount: number;
  averageRating: number | null;
  distribution: number[];
}

export default function SupplierReviewsPage() {
  const router = useRouter();
  const [reviews, setReviews] = useState<SupplierReviewItem[]>([]);
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [query, setQuery] = useState("");
  const [ratingFilter, setRatingFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "APPROVED" | "PENDING">("ALL");

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await fetch("/api/supplier/reviews", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login?next=/supplier/reviews");
        return;
      }
      if (!res.ok) {
        setLoadError(true);
        return;
      }
      const d = await res.json();
      setReviews(d.reviews || []);
      setSummary(d.summary || null);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reviews.filter((r) => {
      if (statusFilter === "APPROVED" && !r.isApproved) return false;
      if (statusFilter === "PENDING" && r.isApproved) return false;
      if (ratingFilter !== "ALL" && Math.round(r.rating) !== Number(ratingFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        r.body.toLowerCase().includes(q) ||
        (r.title || "").toLowerCase().includes(q) ||
        r.product.name.toLowerCase().includes(q) ||
        r.product.sku.toLowerCase().includes(q)
      );
    });
  }, [reviews, query, ratingFilter, statusFilter]);

  return (
    <SupplierShell activeKey="reviews">
      <PageHeader
        title="Reviews & Customer Feedback"
        description="Review verified buyer ratings and feedback across your listed building material SKUs."
      />

      {loading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-28 rounded-[18px]" />
            ))}
          </div>
          <Skeleton className="h-64 rounded-[18px]" />
        </div>
      ) : loadError ? (
        <EmptyState
          icon={RotateCcw}
          title="Could not load product reviews"
          description="There was a temporary issue loading reviews for your catalog."
          action={
            <Button variant="primary" onClick={loadReviews}>
              Retry
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Summary Stats */}
          <RevealSection>
            <StatGrid>
              <StatCard
                label="Average Rating"
                value={summary?.averageRating !== null && summary?.averageRating !== undefined ? `${summary.averageRating} / 5` : "—"}
                icon={Star}
              />
              <StatCard
                label="Total Reviews"
                value={summary?.totalReviews ?? 0}
                icon={MessageSquare}
              />
              <StatCard
                label="Published"
                value={summary?.approvedCount ?? 0}
                icon={CheckCircle2}
              />
              <StatCard
                label="Pending Moderation"
                value={summary?.pendingCount ?? 0}
                icon={Clock}
              />
            </StatGrid>
          </RevealSection>

          {/* Rating Distribution + Filters */}
          {reviews.length > 0 && summary && (
            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="bg-[var(--surface)] p-5 lg:col-span-4">
                <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                  Rating Distribution
                </h2>
                <div className="mt-4 space-y-2.5">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = summary.distribution[star - 1] ?? 0;
                    const pct =
                      summary.totalReviews > 0
                        ? Math.round((count / summary.totalReviews) * 100)
                        : 0;
                    return (
                      <div key={star} className="flex items-center gap-2.5 text-12">
                        <span className="w-10 font-mono font-semibold text-[var(--ink)]">
                          {star} ★
                        </span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--surface-alt)]">
                          <div
                            className="h-full rounded-full bg-amber-400"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="tnum w-8 text-right font-mono text-[var(--muted)]">
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </Card>

              <Card className="flex flex-col justify-between bg-[var(--surface)] p-5 lg:col-span-8">
                <div className="space-y-4">
                  <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                    Filter Feedback
                  </h2>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="min-w-[200px] flex-1">
                      <SearchInput
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search review text, product name, or SKU..."
                      />
                    </div>
                    <div className="w-40 shrink-0">
                      <Select
                        aria-label="Filter by star rating"
                        value={ratingFilter}
                        onChange={(e) => setRatingFilter(e.target.value)}
                      >
                        <option value="ALL">All Ratings</option>
                        <option value="5">5 Stars</option>
                        <option value="4">4 Stars</option>
                        <option value="3">3 Stars</option>
                        <option value="2">2 Stars</option>
                        <option value="1">1 Star</option>
                      </Select>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {(["ALL", "APPROVED", "PENDING"] as const).map((st) => {
                      const active = statusFilter === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStatusFilter(st)}
                          className={`relative rounded-pill border px-3.5 py-1.5 text-12 font-semibold transition-colors ${
                            active
                              ? "border-[var(--accent)] text-white"
                              : "border-[var(--border)] bg-[var(--surface-alt)] text-[var(--muted)]"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="sup-rev-status-pill"
                              transition={SPRING_SNAPPY}
                              className="absolute inset-0 rounded-pill bg-[var(--accent)]"
                            />
                          )}
                          <span className="relative z-10">
                            {st === "ALL"
                              ? "All"
                              : st === "APPROVED"
                                ? "Published"
                                : "Pending Moderation"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p className="mt-4 text-12 text-[var(--muted)]">
                  Reviews are moderated by Dropply admin before appearing on public product pages.
                </p>
              </Card>
            </div>
          )}

          {/* Review List */}
          {reviews.length === 0 ? (
            <EmptyState
              icon={Star}
              title="No customer reviews yet"
              description="Verified buyer reviews on your listed SKUs will appear here once submitted."
              action={
                <Button asChild variant="secondary">
                  <Link href="/supplier/products">Manage Catalog</Link>
                </Button>
              }
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={MessageSquare}
              title="No matching reviews"
              description="Try clearing your search or rating filters."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setQuery("");
                    setRatingFilter("ALL");
                    setStatusFilter("ALL");
                  }}
                >
                  Reset Filters
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              {filtered.map((rev, idx) => (
                <motion.div
                  key={rev.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.28,
                    delay: Math.min(idx * 0.03, 0.2),
                    ease: EASE_EXPO,
                  }}
                >
                  <Card className="bg-[var(--surface)] p-5">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="flex items-start gap-3.5">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[var(--border-soft)] bg-[var(--surface-alt)] p-1">
                          {rev.product.images?.[0] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={rev.product.images[0]}
                              alt={rev.product.name}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <Package size={18} className="text-[var(--ink-muted)]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="inline-flex items-center gap-1 text-13 font-semibold text-[var(--ink)]"
                              aria-label={`${rev.rating} out of 5 stars`}
                            >
                              <Star size={14} className="fill-amber-400 text-amber-400" />
                              {rev.rating} / 5
                            </span>
                            <Badge
                              variant="tone"
                              tone={rev.isApproved ? "ok" : "warn"}
                            >
                              {rev.isApproved ? "Published" : "Pending Moderation"}
                            </Badge>
                            {rev.verifiedPurchase && (
                              <Badge variant="tone" tone="info">
                                Verified Purchase
                              </Badge>
                            )}
                          </div>

                          <Link
                            href={`/products/${rev.product.slug}`}
                            target="_blank"
                            className="mt-1.5 inline-flex items-center gap-1 text-13 font-semibold text-[var(--accent)] hover:underline"
                          >
                            {rev.product.name} ({rev.product.sku})
                            <ExternalLink size={11} />
                          </Link>

                          {rev.title && (
                            <h3 className="mt-2 text-15 font-semibold text-[var(--ink)]">
                              {rev.title}
                            </h3>
                          )}
                          <p className="mt-1 text-14 leading-relaxed text-[var(--muted)]">
                            {rev.body}
                          </p>
                          <p className="mt-2 text-12 text-[var(--muted)]">
                            By <strong className="text-[var(--ink)]">{rev.authorName}</strong> ·{" "}
                            {formatDate(rev.createdAt)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}
    </SupplierShell>
  );
}
