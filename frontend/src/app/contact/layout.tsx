import type { Metadata } from "next";
import Script from "next/script";
import { SITE_URL } from "@/lib/seo";

const title = "Contact Us";
const description =
  "Get in touch with VBGS Charitable Trust — reach our team for donations, volunteering, partnerships, or general enquiries.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/contact" },
  openGraph: {
    title,
    description,
    url: "/contact",
    images: [
      {
        url: "/api/og?title=Contact%20Us&subtitle=" + encodeURIComponent(description),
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
    { "@type": "ListItem", position: 2, name: "Contact", item: `${SITE_URL}/contact` },
  ],
};

// ContactPage schema — explicitly marks this as a contact page for Google
const contactPageSchema = {
  "@context": "https://schema.org",
  "@type": "ContactPage",
  name: "Contact VBGS Charitable Trust",
  description:
    "Contact VBGS Charitable Trust for donations, volunteering opportunities, corporate partnerships, or general enquiries about our programs in Andhra Pradesh.",
  url: `${SITE_URL}/contact`,
  mainEntity: {
    "@type": "Organization",
    name: "VBGS Charitable Trust",
    url: SITE_URL,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "Donor Support",
      url: `${SITE_URL}/contact`,
      availableLanguage: ["English", "Telugu"],
    },
  },
};

// FAQPage schema for Contact — AEO signal for common contact questions
const contactFaqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "How do I contact VBGS Charitable Trust?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "You can reach VBGS Charitable Trust through the contact form at https://www.vbgscharitabletrust.org/contact. The team responds within 2 business days.",
      },
    },
    {
      "@type": "Question",
      name: "How do I volunteer with VBGS Charitable Trust?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Fill out the contact form at https://www.vbgscharitabletrust.org/contact and mention you'd like to volunteer. Our field coordinators will get back to you with current opportunities.",
      },
    },
    {
      "@type": "Question",
      name: "Does VBGS Charitable Trust accept corporate CSR donations?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes. VBGS Charitable Trust is registered under Section 80G and qualifies as a CSR recipient under the Companies Act, 2013. Contact us for partnership discussions.",
      },
    },
  ],
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Script
        id="contact-breadcrumb"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <Script
        id="contact-page"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(contactPageSchema) }}
      />
      <Script
        id="contact-faq"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(contactFaqSchema) }}
      />
      {children}
    </>
  );
}
