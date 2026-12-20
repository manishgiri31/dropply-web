"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface ReviewRow {
  id: string;
  rating: number;
  body: string;
  isApproved: boolean;
  product: { name: string; sku: string } | null;
  user: { email: string };
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<ReviewRow[]>([]);

  async function load() {
    const res = await fetch("/api/admin/reviews");
    if (res.ok) {
      const data = await res.json();
      setReviews(data.reviews || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function toggleApproval(id: string, current: boolean) {
    await fetch("/api/admin/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isApproved: !current }),
    });
    load();
  }

  return (
    <AdminShell activeKey="reviews">
      <PageHeader
        title="Product Review Moderation"
        description="Approve verified buyer reviews on hardware, plywood, and sanitaryware SKUs."
      />
      <Card className="p-5 divide-y divide-neutral-100">
        {reviews.map((rev) => (
          <div key={rev.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
            <div>
              <div className="font-semibold text-neutral-900">
                {rev.product?.name || "Product"} ({rev.rating}/5 ★)
              </div>
              <p className="text-xs text-neutral-600">{rev.body}</p>
              <p className="text-[11px] font-mono text-neutral-400">{rev.user.email}</p>
            </div>
            <Button size="sm" variant="secondary" onClick={() => toggleApproval(rev.id, rev.isApproved)}>
              {rev.isApproved ? "Hide Review" : "Approve"}
            </Button>
          </div>
        ))}
        {reviews.length === 0 && (
          <p className="py-8 text-center text-sm text-neutral-500">No buyer reviews submitted.</p>
        )}
      </Card>
    </AdminShell>
  );
}
