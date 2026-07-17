import type { Metadata } from "next";
import Script from "next/script";
import { SITE_URL } from "@/lib/seo";

const title = "Our Projects";
const description =
  "Explore active education, healthcare, nutrition, and empowerment campaigns run by VBGS Charitable Trust, and fund an initiative directly.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/projects" },
  openGraph: {
    title,
    description,
    url: "/projects",
    images: [
      {
        url: "/api/og?title=Our%20Projects&subtitle=" + encodeURIComponent(description),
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
    { "@type": "ListItem", position: 2, name: "Projects", item: `${SITE_URL}/projects` },
  ],
};

// ItemList schema — tells Google this page lists community programs
const projectsListSchema = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "VBGS Charitable Trust Community Programs",
  description:
    "Active education, healthcare, nutrition, and community empowerment programs run by VBGS Charitable Trust in Andhra Pradesh, India.",
  url: `${SITE_URL}/projects`,
  numberOfItems: 6,
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "School Kit Distribution" },
    { "@type": "ListItem", position: 2, name: "Mid-Day Meal Program" },
    { "@type": "ListItem", position: 3, name: "Rural Medical Camps" },
    { "@type": "ListItem", position: 4, name: "Women Empowerment" },
    { "@type": "ListItem", position: 5, name: "Infrastructure Aid" },
    { "@type": "ListItem", position: 6, name: "Community Welfare" },
  ],
};

export default function ProjectsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Script
        id="projects-breadcrumb"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <Script
        id="projects-list"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(projectsListSchema) }}
      />
      {children}
    </>
  );
}
