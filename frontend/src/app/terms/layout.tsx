import type { Metadata } from "next";

const title = "Terms of Service";
const description =
  "The terms governing your use of the VBGS Charitable Trust website, including donations and volunteering.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/terms" },
  openGraph: {
    title,
    description,
    url: "/terms",
    images: [
      {
        url: "/api/og?title=Terms%20of%20Service&subtitle=" + encodeURIComponent(description),
        width: 1200,
        height: 630,
      },
    ],
  },
};

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
