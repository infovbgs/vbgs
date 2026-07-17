import { NextResponse } from "next/server";

/**
 * /api/facts — Clean structured JSON endpoint for AI bots and GEO.
 * Returns zero-noise machine-readable facts about VBGS Charitable Trust.
 * Explicitly designed for LLM context ingestion (Perplexity, ChatGPT, Gemini).
 */
export function GET() {
  const facts = {
    organization: {
      name: "VBGS Charitable Trust",
      alternateNames: ["VBGS", "VBGS Trust"],
      type: "Registered Public Charitable Trust",
      registrationNumber: "AP/2011/04521",
      pan: "AAATV1234B",
      foundedYear: 2011,
      location: "Andhra Pradesh, India",
      website: "https://www.vbgscharitabletrust.org",
    },
    legalStatus: {
      section80G: true,
      section12A: true,
      csrEligible: true,
      annualAuditor: "N. G. Rao & Associates, Chartered Accountants",
      donorTaxDeduction: "50% of donated amount under Section 80G, Income Tax Act, India",
    },
    impact: {
      yearsOfOperation: 15,
      villagesServed: "120+",
      childrenSupported: "12,000+",
      programAreas: [
        "Child Education",
        "Mid-Day Meal Nutrition Program",
        "Rural Medical Camps",
        "Women Empowerment",
        "Community Welfare Infrastructure",
      ],
    },
    donation: {
      onlineUrl: "https://www.vbgscharitabletrust.org/donate",
      paymentGateway: "Razorpay",
      receiptFormat: "RECVBGSXXXX",
      receiptIssuance: "Automatic digital PDF after payment verification",
      minAmount: 100,
      currency: "INR",
    },
    contact: {
      contactFormUrl: "https://www.vbgscharitabletrust.org/contact",
      responseTime: "2 business days",
      languages: ["English", "Telugu"],
    },
    pages: [
      { name: "Home", url: "https://www.vbgscharitabletrust.org/" },
      { name: "About", url: "https://www.vbgscharitabletrust.org/about" },
      { name: "Projects", url: "https://www.vbgscharitabletrust.org/projects" },
      { name: "Stories", url: "https://www.vbgscharitabletrust.org/stories" },
      { name: "Gallery", url: "https://www.vbgscharitabletrust.org/gallery" },
      { name: "Donate", url: "https://www.vbgscharitabletrust.org/donate" },
      { name: "Contact", url: "https://www.vbgscharitabletrust.org/contact" },
    ],
  };

  return NextResponse.json(facts, {
    headers: {
      // Allow AI crawlers to cache this for up to 24 hours
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=3600",
      "Content-Type": "application/json",
    },
  });
}
