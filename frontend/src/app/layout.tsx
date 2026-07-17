import type { Metadata, Viewport } from "next";
import { Inter, Merriweather, Roboto_Mono } from "next/font/google";
import "./globals.css";
import { ConditionalHeader, ConditionalFooter } from "@/components/layout/ConditionalLayout";
import { SITE_NAME, SITE_DESCRIPTION, SITE_KEYWORDS, SITE_URL } from "@/lib/seo";
import { AuthProvider } from "@/context/AuthContext";
import { WhatsAppWidget } from "@/components/layout/WhatsAppWidget";
import { ToastNotification } from "@/components/layout/ToastNotification";
import Script from "next/script";

// Body, UI, forms — extremely legible on digital screens
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// Headings, mission statements, stories — warm and readable
const merriweather = Merriweather({
  variable: "--font-merriweather",
  subsets: ["latin"],
  weight: ["300", "400", "700"],
  display: "swap",
});

// Numeric labels, category tags, receipt numbers
const robotoMono = Roboto_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | Trust, & Impact`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: `${SITE_NAME} | Trust, & Impact`,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: SITE_NAME,
    images: [
      {
        url: "/api/og",
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} — Trust, & Impact`,
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} | Trust, Transparency & Impact`,
    description: SITE_DESCRIPTION,
    images: ["/api/og"],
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
  icons: {
    icon: "/logos/vbgs_ledger_notext.png",
    shortcut: "/logos/vbgs_ledger_notext.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0E1729",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": ["Organization", "NGO"],
    name: SITE_NAME,
    alternateName: "VBGS",
    url: SITE_URL,
    logo: `${SITE_URL}/logos/vbgs_ledger_notext.png`,
    description: SITE_DESCRIPTION,
    foundingDate: "2011",
    areaServed: "Andhra Pradesh, India",
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "Donor Support",
      url: `${SITE_URL}/contact`,
    },
    sameAs: [`${SITE_URL}`],
    identifier: [
      { "@type": "PropertyValue", name: "Registration Number", value: "AP/2011/04521" },
      { "@type": "PropertyValue", name: "PAN", value: "AAATV1234B" },
      { "@type": "PropertyValue", name: "Section 80G", value: "Certified" },
      { "@type": "PropertyValue", name: "Section 12A", value: "Compliant" },
    ],
  };

  return (
    <html
      lang="en"
      className={`${inter.variable} ${merriweather.variable} ${robotoMono.variable} h-full antialiased`}
    >
      <head>
        {/* Organization JSON-LD — GEO/AEO signal for LLMs and answer engines */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        {gaId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${gaId}', {
                  page_path: window.location.pathname,
                });
              `}
            </Script>
          </>
        )}
      </head>
      <body className="min-h-full flex flex-col bg-paper text-ink font-sans">
        <AuthProvider>
          <ConditionalHeader />
          <main className="flex-1 flex flex-col">{children}</main>
          <ConditionalFooter />
          <WhatsAppWidget />
          <ToastNotification />
        </AuthProvider>
      </body>
    </html>
  );
}
