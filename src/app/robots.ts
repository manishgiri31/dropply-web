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
          "/about",
          "/become-buyer",
          "/become-supplier",
          "/contact",
          "/terms",
          "/privacy",
          "/cancellation-policy",
        ],
        disallow: ["/admin", "/supplier", "/buyer", "/api", "/login", "/register"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
