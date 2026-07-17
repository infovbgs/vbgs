import Link from "next/link";

export default function NotFound() {
  return (
    <div className="bg-paper min-h-screen flex items-center justify-center py-24">
      <div className="mx-auto max-w-md px-6 text-center">
        <p className="font-mono text-xs font-semibold tracking-wider text-gold-deep uppercase">
          404
        </p>
        <h1 className="text-3xl font-serif font-semibold text-navy mt-3">
          Page not found
        </h1>
        <p className="mt-4 text-sm text-ink-soft leading-relaxed">
          The page you&apos;re looking for doesn&apos;t exist or may have moved.
        </p>
        <Link
          href="/"
          className="inline-block mt-8 bg-navy hover:bg-navy-deep text-white px-5 py-3 rounded-xl font-semibold text-xs shadow-diffused transition-transform hover:-translate-y-0.5"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
