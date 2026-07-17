"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import Link from "next/link";
import "./globals.css";

// Catches errors thrown by the root layout itself (rare, but not handled by
// app/error.tsx - that one only wraps everything *below* the root layout).
// Must define its own <html>/<body>, since it fully replaces the root
// layout when active - re-importing globals.css keeps the Tailwind styling
// this fallback UI relies on.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex items-center justify-center bg-paper text-ink font-sans py-24">
        <div className="mx-auto max-w-md px-6 text-center">
          <p className="font-mono text-xs font-semibold tracking-wider text-gold-deep uppercase">
            Something went wrong
          </p>
          <h1 className="text-3xl font-serif font-semibold text-navy mt-3">
            We hit a snag
          </h1>
          <p className="mt-4 text-sm text-ink-soft leading-relaxed">
            A critical error occurred. Please try again, or head back to the
            homepage.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <button
              onClick={reset}
              className="inline-block bg-navy hover:bg-navy-deep text-white px-5 py-3 rounded-xl font-semibold text-xs shadow-diffused transition-transform hover:-translate-y-0.5"
            >
              Try Again
            </button>
            <Link
              href="/"
              className="inline-block border border-line text-navy hover:bg-paper-dim px-5 py-3 rounded-xl font-semibold text-xs transition-colors"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
