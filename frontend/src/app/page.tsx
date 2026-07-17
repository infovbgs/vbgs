import { Hero } from "@/components/home/Hero";
import { Causes } from "@/components/home/Causes";
import { ProjectsPreview } from "@/components/home/ProjectsPreview";
import { Testimonials } from "@/components/home/Testimonials";
import { Stories } from "@/components/home/Stories";
import { Newsletter } from "@/components/home/Newsletter";
import { SITE_NAME, SITE_URL } from "@/lib/seo";

// Organization — tells Google/LLMs exactly who VBGS is
const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": ["Organization", "NGO"],
  name: SITE_NAME,
  alternateName: "VBGS",
  url: SITE_URL,
  logo: `${SITE_URL}/logos/vbgs_ledger_notext.png`,
  description:
    "VBGS Charitable Trust is a registered public charitable trust working across education, child nutrition, medical help, and community welfare in Andhra Pradesh, India since 2011. Over 12,000 children supported across 120+ villages.",
  foundingDate: "2011",
  areaServed: "Andhra Pradesh, India",
  address: {
    "@type": "PostalAddress",
    addressRegion: "Andhra Pradesh",
    addressCountry: "IN",
  },
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "Donor Support",
    url: `${SITE_URL}/contact`,
  },
  identifier: [
    { "@type": "PropertyValue", name: "Registration Number", value: "AP/2011/04521" },
    { "@type": "PropertyValue", name: "PAN", value: "AAATV1234B" },
    { "@type": "PropertyValue", name: "Section 80G", value: "Certified" },
    { "@type": "PropertyValue", name: "Section 12A", value: "Compliant" },
  ],
  numberOfEmployees: { "@type": "QuantitativeValue", value: 15 },
};

// WebSite — enables Google Sitelinks Search Box and tells crawlers the site scope
const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: SITE_URL,
  description:
    "Official website of VBGS Charitable Trust — donate online, explore projects, and read field stories.",
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: `${SITE_URL}/stories?q={search_term_string}`,
    },
    "query-input": "required name=search_term_string",
  },
};

export default function Home() {
  return (
    <div className="flex flex-col w-full">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />
      <Hero />
      <Causes />
      <ProjectsPreview />
      <Stories />
      <Testimonials />
      <Newsletter />
    </div>
  );
}

