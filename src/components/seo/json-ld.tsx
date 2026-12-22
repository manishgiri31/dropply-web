const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://dropply.in";

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function buildPostalAddressSchema() {
  return {
    "@type": "PostalAddress",
    streetAddress:
      process.env.NEXT_PUBLIC_COMPANY_ADDRESS ||
      "Khadda Colony, Garhi Road, Old Hamida",
    addressLocality: "Yamuna Nagar",
    addressRegion: "Haryana",
    postalCode: "135001",
    addressCountry: "IN",
  };
}

export function buildReturnPolicySchema() {
  return {
    "@type": "MerchantReturnPolicy",
    applicableCountry: "IN",
    returnPolicyCategory:
      "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: 7,
    returnMethod: "https://schema.org/ReturnByMail",
    returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
  };
}

export function buildShippingDetailsSchema(shippingRate = 110) {
  return {
    "@type": "OfferShippingDetails",
    shippingRate: {
      "@type": "MonetaryAmount",
      value: shippingRate,
      currency: "INR",
    },
    shippingDestination: {
      "@type": "DefinedRegion",
      addressCountry: "IN",
    },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      handlingTime: {
        "@type": "QuantitativeValue",
        minValue: 1,
        maxValue: 2,
        unitCode: "DAY",
      },
      transitTime: {
        "@type": "QuantitativeValue",
        minValue: 2,
        maxValue: 6,
        unitCode: "DAY",
      },
    },
  };
}

export function OrganizationJsonLd() {
  const name = process.env.NEXT_PUBLIC_COMPANY_NAME || "Dropply Enterprises";
  const phone = process.env.NEXT_PUBLIC_COMPANY_PHONE || "+91 72067 94749";
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Organization",
        "@id": `${APP_URL}#organization`,
        name,
        url: APP_URL,
        logo: `${APP_URL}/images/dropply-logo.png`,
        telephone: phone,
        address: buildPostalAddressSchema(),
        contactPoint: [
          {
            "@type": "ContactPoint",
            telephone: phone,
            email: "info@dropply.in",
            contactType: "sales",
            areaServed: "IN",
            availableLanguage: ["English", "Hindi"],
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
  );
}

export function LocalBusinessJsonLd() {
  const name = process.env.NEXT_PUBLIC_COMPANY_NAME || "Dropply Enterprises";
  const phone = process.env.NEXT_PUBLIC_COMPANY_PHONE || "+91 72067 94749";
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        "@id": `${APP_URL}#localbusiness`,
        name: `${name} — Yamuna Nagar Hub`,
        url: APP_URL,
        image: `${APP_URL}/images/dropply-logo.png`,
        telephone: phone,
        priceRange: "₹₹",
        address: buildPostalAddressSchema(),
        openingHoursSpecification: [
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: [
              "Monday",
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday",
            ],
            opens: "09:30",
            closes: "19:00",
          },
        ],
      }}
    />
  );
}

export function WebPageJsonLd({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}) {
  const url = `${APP_URL}${path.startsWith("/") ? path : `/${path}`}`;
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: title,
        description,
        isPartOf: { "@id": `${APP_URL}#website` },
        publisher: { "@id": `${APP_URL}#organization` },
      }}
    />
  );
}

export function BreadcrumbJsonLd({
  items,
}: {
  items: Array<{ name: string; path: string }>;
}) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map((item, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: item.name,
          item: `${APP_URL}${item.path.startsWith("/") ? item.path : `/${item.path}`}`,
        })),
      }}
    />
  );
}

export function ItemListJsonLd({
  name,
  items,
}: {
  name: string;
  items: Array<{ name: string; url: string; image?: string; price?: number }>;
}) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "ItemList",
        name,
        numberOfItems: items.length,
        itemListElement: items.map((item, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          url: item.url.startsWith("http") ? item.url : `${APP_URL}${item.url}`,
          name: item.name,
          ...(item.image ? { image: item.image } : {}),
        })),
      }}
    />
  );
}

export function FaqPageJsonLd({
  faqs,
}: {
  faqs: Array<{ question: string; answer: string }>;
}) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: f.answer,
          },
        })),
      }}
    />
  );
}

export function BlogPostingJsonLd({
  headline,
  description,
  path,
  authorName,
  authorRole,
  datePublished,
  dateModified,
}: {
  headline: string;
  description: string;
  path: string;
  authorName: string;
  authorRole?: string;
  datePublished: string;
  dateModified?: string;
}) {
  const url = `${APP_URL}${path.startsWith("/") ? path : `/${path}`}`;
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline,
        description,
        url,
        datePublished,
        dateModified: dateModified || datePublished,
        author: {
          "@type": "Person",
          name: authorName,
          ...(authorRole ? { jobTitle: authorRole } : {}),
        },
        publisher: { "@id": `${APP_URL}#organization` },
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
      }}
    />
  );
}
