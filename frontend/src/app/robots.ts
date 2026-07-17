import { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        // Standard web crawlers
        userAgent: "*",
        allow: ["/", "/api/og", "/api/facts"],
        // /admin/ is intentionally NOT disallowed here — a robots.txt
        // disallow would stop Google from crawling it, which means it
        // would never see the noindex tag in admin/layout.tsx and could
        // still list the bare URL. Letting it crawl + noindex is what
        // reliably keeps it out of search results.
        disallow: ["/api/"],
      },
      // Explicitly allow major AI crawlers so LLMs index trust content for GEO
      { userAgent: "GPTBot", allow: "/" },
      { userAgent: "ClaudeBot", allow: "/" },
      { userAgent: "PerplexityBot", allow: "/" },
      { userAgent: "Google-Extended", allow: "/" },
      { userAgent: "Applebot-Extended", allow: "/" },
      { userAgent: "Amazonbot", allow: "/" },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

