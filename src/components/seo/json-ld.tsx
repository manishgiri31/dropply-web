export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function OrganizationJsonLd() {
  const name = process.env.NEXT_PUBLIC_COMPANY_NAME || "Dropply Enterprises";
  const url = process.env.NEXT_PUBLIC_APP_URL || "https://dropply.in";
  const phone = process.env.NEXT_PUBLIC_COMPANY_PHONE || "+91-98120-00000";
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "WholesaleStore",
        name,
        url,
        logo: `${url}/images/dropply-logo.png`,
        telephone: phone,
        address: {
          "@type": "PostalAddress",
          streetAddress: "Industrial Area, Jagadhri Road",
          addressLocality: "Yamunanagar",
          addressRegion: "Haryana",
          postalCode: "135001",
          addressCountry: "IN",
        },
      }}
    />
  );
}
