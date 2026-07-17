import type { Metadata } from "next";
import Script from "next/script";
import { SITE_URL } from "@/lib/seo";

const title = "Photo & Video Gallery";
const description =
  "Real photos and videos from VBGS Charitable Trust's education, healthcare, and nutrition programs across rural India.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/gallery" },
  openGraph: {
    title,
    description,
    url: "/gallery",
    images: [
      {
        url: "/api/og?title=Our%20Gallery&subtitle=" + encodeURIComponent(description),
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
    { "@type": "ListItem", position: 2, name: "Gallery", item: `${SITE_URL}/gallery` },
  ],
};

// ImageGallery schema — signals this is a media archive
const gallerySchema = {
  "@context": "https://schema.org",
  "@type": "ImageGallery",
  name: "VBGS Charitable Trust Photo Gallery",
  description:
    "Documentary photographs from VBGS Charitable Trust's field programs — school kit distributions, medical camps, nutrition drives, and community events across Andhra Pradesh.",
  url: `${SITE_URL}/gallery`,
  author: {
    "@type": "Organization",
    name: "VBGS Charitable Trust",
    url: SITE_URL,
  },
};

export default function GalleryLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Script
        id="gallery-breadcrumb"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <Script
        id="gallery-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(gallerySchema) }}
      />
      {children}
    </>
  );
}
