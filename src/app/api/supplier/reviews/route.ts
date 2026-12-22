import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";

export async function GET() {
  const guard = await requireAuth(["SUPPLIER"]);
  if (!guard.ok) return guard.response;

  const supplier = await prisma.supplier.findUnique({
    where: { userId: guard.auth.userId },
    select: { id: true },
  });

  if (!supplier) {
    return NextResponse.json({ error: "Supplier not found" }, { status: 404 });
  }

  const rawReviews = await prisma.review.findMany({
    where: {
      product: { supplierId: supplier.id },
    },
    orderBy: { createdAt: "desc" },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          sku: true,
          slug: true,
          images: true,
        },
      },
      user: {
        select: { name: true },
      },
    },
  });

  const distribution = [0, 0, 0, 0, 0];
  let sum = 0;
  let approvedCount = 0;

  const reviews = rawReviews.map((r) => {
    const clamped = Math.min(5, Math.max(1, Math.round(r.rating)));
    distribution[clamped - 1] += 1;
    sum += r.rating;
    if (r.isApproved) approvedCount += 1;

    return {
      id: r.id,
      rating: r.rating,
      title: r.title,
      body: r.body,
      verifiedPurchase: r.verifiedPurchase,
      isApproved: r.isApproved,
      createdAt: r.createdAt.toISOString(),
      authorName: r.user?.name || "Trade Buyer",
      product: r.product,
    };
  });

  const totalReviews = reviews.length;
  const averageRating =
    totalReviews > 0 ? Number((sum / totalReviews).toFixed(1)) : null;

  return NextResponse.json({
    reviews,
    summary: {
      totalReviews,
      approvedCount,
      pendingCount: totalReviews - approvedCount,
      averageRating,
      distribution,
    },
  });
}
