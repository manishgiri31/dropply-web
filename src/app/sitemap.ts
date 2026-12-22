import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://dropply.in";

  const staticRoutes = [
    "",
    "/products",
    "/categories",
    "/shop-by-use",
    "/brands",
    "/compare",
    "/bundles",
    "/subscriptions",
    "/replacement-parts",
    "/gift-finder",
    "/stores",
    "/track-order",
    "/guides/buying",
    "/guides/size-and-fit",
    "/guides/compatibility",
    "/guides/setup",
    "/shipping-and-delivery",
    "/returns-and-exchanges",
    "/warranty",
    "/faq",
    "/about",
    "/become-buyer",
    "/become-supplier",
    "/contact",
    "/cancellation-policy",
    "/cookies",
    "/privacy",
    "/terms",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));

  try {
    const [categories, products] = await Promise.all([
      prisma.category.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
      prisma.product.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true }, take: 500 }),
    ]);

    return [
      ...staticRoutes,
      ...categories.map((c) => ({
        url: `${baseUrl}/categories/${c.slug}`,
        lastModified: c.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.75,
      })),
      ...products.map((p) => ({
        url: `${baseUrl}/products/${p.slug}`,
        lastModified: p.updatedAt,
        changeFrequency: "daily" as const,
        priority: 0.85,
      })),
    ];
  } catch {
    return staticRoutes;
  }
}
