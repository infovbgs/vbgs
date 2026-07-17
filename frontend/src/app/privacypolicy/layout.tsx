import type { Metadata } from "next";

const title = "Privacy Policy";
const description =
  "How VBGS Charitable Trust collects, uses, and protects your information.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/privacypolicy" },
  openGraph: {
    title,
    description,
    url: "/privacypolicy",
    images: [
      {
        url: "/api/og?title=Privacy%20Policy&subtitle=" + encodeURIComponent(description),
        width: 1200,
        height: 630,
      },
    ],
  },
};

export default function PrivacyPolicyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
