"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log to the console (and, in a real prod deployment, an error
    // reporting service) so a crash on this route can be traced back to
    // its digest in the server logs.
    console.error(error);
  }, [error]);

  return (
    <div className="bg-paper min-h-screen flex items-center justify-center py-24">
      <div className="mx-auto max-w-md px-6 text-center">
        <p className="font-mono text-xs font-semibold tracking-wider text-gold-deep uppercase">
          Something went wrong
        </p>
        <h1 className="text-3xl font-serif font-semibold text-navy mt-3">
          We hit a snag
        </h1>
        <p className="mt-4 text-sm text-ink-soft leading-relaxed">
          An unexpected error occurred while loading this page. Please try
          again, or head back to the homepage.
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
    </div>
  );
}
