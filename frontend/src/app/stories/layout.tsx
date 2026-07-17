import type { Metadata } from "next";
import Script from "next/script";
import { SITE_URL } from "@/lib/seo";

const title = "Stories From the Field";
const description =
  "Real stories from the villages, schools, and clinics where VBGS Charitable Trust works — the people we've met and what your donations look like on the ground.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/stories" },
  openGraph: {
    title,
    description,
    url: "/stories",
    images: [
      {
        url: "/api/og?title=From%20the%20Field&subtitle=" + encodeURIComponent(description),
        width: 1200,
        height: 630,
      },
    ],
  },
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
    { "@type": "ListItem", position: 2, name: "Stories", item: `${SITE_URL}/stories` },
  ],
};

// Blog schema — tells Google this is a collection of articles
const blogSchema = {
  "@context": "https://schema.org",
  "@type": "Blog",
  name: "VBGS Field Stories",
  description:
    "First-hand field reports and beneficiary stories from VBGS Charitable Trust's programs across Andhra Pradesh's villages.",
  url: `${SITE_URL}/stories`,
  publisher: {
    "@type": "Organization",
    name: "VBGS Charitable Trust",
    url: SITE_URL,
  },
};

export default function StoriesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Script
        id="stories-breadcrumb"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <Script
        id="stories-blog"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogSchema) }}
      />
      {children}
    </>
  );
}
