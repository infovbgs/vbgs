import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { SITE_NAME } from "@/lib/seo";

export const runtime = "edge";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const title = searchParams.get("title") || "Trust, Transparency & Impact";
  const subtitle =
    searchParams.get("subtitle") ||
    "Education, healthcare, and nutrition programs across rural India since 2011.";

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          background: "#0E1729",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "center",
          padding: "80px",
          fontFamily: "sans-serif",
        }}
      >
        <p
          style={{
            color: "#D9A02D",
            fontSize: "22px",
            fontWeight: 700,
            letterSpacing: "2px",
            textTransform: "uppercase",
            margin: "0 0 20px",
          }}
        >
          {SITE_NAME}
        </p>
        <h1
          style={{
            color: "#fff",
            fontSize: "60px",
            fontWeight: 700,
            margin: "0 0 24px",
            lineHeight: 1.15,
            maxWidth: "1000px",
          }}
        >
          {title}
        </h1>
        <p
          style={{
            color: "#B9C0D6",
            fontSize: "26px",
            margin: 0,
            maxWidth: "820px",
          }}
        >
          {subtitle}
        </p>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
