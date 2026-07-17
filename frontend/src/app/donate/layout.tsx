import type { Metadata } from "next";
import Script from "next/script";
import { SITE_URL } from "@/lib/seo";

const title = "Donate";
const description =
  "Make a tax-deductible donation to VBGS Charitable Trust under Section 80G. Support education, healthcare, and nutrition programs, or fund a specific project directly.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/donate" },
  openGraph: {
    title,
    description,
    url: "/donate",
    images: [
      {
        url: "/api/og?title=Donate%20Now&subtitle=" + encodeURIComponent(description),
        width: 1200,
        height: 630,
      },
    ],
  },
};

const donateSchema = {
  "@context": "https://schema.org",
  "@type": "DonateAction",
  name: "Donate to VBGS Charitable Trust",
  description:
    "Make a tax-deductible donation under Section 80G of the Indian Income Tax Act. Funds go directly to education, healthcare, and nutrition programs across Andhra Pradesh.",
  url: `${SITE_URL}/donate`,
  recipient: {
    "@type": "NGO",
    name: "VBGS Charitable Trust",
    url: SITE_URL,
    identifier: "AP/2011/04521",
  },
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
    { "@type": "ListItem", position: 2, name: "Donate", item: `${SITE_URL}/donate` },
  ],
};

export default function DonateLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Script
        id="donate-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(donateSchema) }}
      />
      <Script
        id="donate-breadcrumb"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {children}
    </>
  );
}

