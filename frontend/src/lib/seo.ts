// Single source of truth for site-wide SEO values.
// SITE_URL is a placeholder until the production domain is finalized —
// update it here only, everything else (metadataBase, sitemap, robots,
// canonical URLs, JSON-LD) reads from this constant.
export const SITE_URL = "https://www.vbgscharitabletrust.org";

export const SITE_NAME = "VBGS Charitable Trust";

export const SITE_DESCRIPTION =
  "VBGS Charitable Trust is a registered public charitable trust working across education, child nutrition, medical help, and community welfare in India since 2011.";

export const SITE_KEYWORDS = [
  "VBGS Charitable Trust",
  "charitable trust India",
  "NGO donation India",
  "80G tax exemption donation",
  "child education charity",
  "rural healthcare NGO",
  "mid-day meal program",
  "donate to NGO India",
  "volunteer India NGO",
  "Andhra Pradesh charity",
  "VBGS",
];

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}
