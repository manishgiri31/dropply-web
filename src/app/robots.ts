import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://dropply.in";
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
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
          "/guides",
          "/shipping-and-delivery",
          "/returns-and-exchanges",
          "/warranty",
          "/faq",
          "/about",
          "/become-buyer",
          "/become-supplier",
          "/contact",
          "/terms",
          "/privacy",
          "/cookies",
          "/cancellation-policy",
        ],
        disallow: ["/admin", "/supplier", "/buyer", "/api", "/login", "/register", "/thank-you"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
