import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "@/components/providers";
import { JsonLd, LocalBusinessJsonLd } from "@/components/seo/json-ld";

const APP_URL = "https://dropply.in";
const CDN_URL = "https://cdn.dropply.in";

const inter = localFont({
  src: "./fonts/InterVF.woff2",
  weight: "300 700",
  variable: "--font-body",
  display: "swap",
  fallback: ["-apple-system", "BlinkMacSystemFont", "SF Pro Text", "Segoe UI", "system-ui", "sans-serif"],
});

const ibmPlexMono = localFont({
  src: [
    {
      path: "./fonts/IBMPlexMono-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/IBMPlexMono-Medium.woff2",
      weight: "500",
      style: "normal",
    },
  ],
  variable: "--font-mono",
  display: "swap",
  fallback: ["ui-monospace", "SFMono-Regular", "monospace"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#ffffff",
};

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "Dropply Enterprises | B2B Wholesale Hardware, Plywood Fittings & Sanitaryware",
    template: "%s | Dropply Enterprises",
  },
  description:
    "Dropply Enterprises (dropply.in) — Zero-inventory B2B wholesale & dropshipping platform for architectural hardware, fasteners, plywood & furniture fittings, and sanitaryware from Yamuna Nagar, Haryana.",
  keywords: [
    "Dropply",
    "Dropply Enterprises",
    "B2B hardware wholesale",
    "architectural hardware India",
    "plywood furniture fittings",
    "sanitaryware wholesale",
    "screws and fasteners B2B",
    "Yamuna Nagar hardware hub",
    "GST wholesale dropshipping",
  ],
  authors: [{ name: "Dropply Enterprises", url: APP_URL }],
  creator: "Dropply Enterprises",
  publisher: "Dropply Enterprises",
  alternates: {
    canonical: APP_URL,
  },
  icons: {
    icon: [{ url: "/icon.png", type: "image/png" }],
    apple: [{ url: "/apple-icon.png", type: "image/png" }],
    shortcut: ["/icon.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: APP_URL,
    siteName: "Dropply Enterprises",
    title: "Dropply Enterprises | B2B Wholesale Hardware, Plywood Fittings & Sanitaryware",
    description:
      "Factory-direct B2B wholesale hardware, plywood & furniture fittings, and sanitaryware from Yamuna Nagar, Haryana. Volume slab pricing and GST invoicing.",
    images: [
      {
        url: "/images/dropply-logo.png",
        width: 512,
        height: 512,
        alt: "Dropply Enterprises — B2B Wholesale Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Dropply Enterprises | B2B Wholesale Hardware & Sanitaryware",
    description:
      "Factory-direct B2B wholesale hardware, plywood fittings, and sanitaryware with live slab pricing and GST invoicing.",
    images: ["/images/dropply-logo.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${ibmPlexMono.variable} light`}>
      <body className="min-h-screen bg-[var(--surface)] font-body text-[var(--ink)] antialiased">
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Organization",
            "@id": `${APP_URL}#organization`,
            name: "Dropply Enterprises",
            url: APP_URL,
            logo: `${APP_URL}/images/dropply-logo.png`,
            image: `${CDN_URL}/brand/og-default.png`,
            description:
              "B2B wholesale & dropshipping platform for architectural hardware, plywood & furniture fittings, and sanitaryware.",
            address: {
              "@type": "PostalAddress",
              streetAddress: "Khadda Colony, Garhi Road, Old Hamida",
              addressLocality: "Yamuna Nagar",
              addressRegion: "Haryana",
              postalCode: "135001",
              addressCountry: "IN",
            },
            contactPoint: [
              {
                "@type": "ContactPoint",
                telephone: "+91 72067 94749",
                email: "info@dropply.in",
                contactType: "sales",
                areaServed: "IN",
              },
              {
                "@type": "ContactPoint",
                email: "accounts@dropply.in",
                contactType: "billing support",
                areaServed: "IN",
              },
            ],
          }}
        />
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "WebSite",
            "@id": `${APP_URL}#website`,
            name: "Dropply Enterprises",
            url: APP_URL,
            publisher: { "@id": `${APP_URL}#organization` },
            potentialAction: {
              "@type": "SearchAction",
              target: `${APP_URL}/products?q={search_term_string}`,
              "query-input": "required name=search_term_string",
            },
          }}
        />
        <LocalBusinessJsonLd />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
