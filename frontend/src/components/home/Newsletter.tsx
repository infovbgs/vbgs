"use client";
import { API_BASE_URL } from "@/lib/api";


import React, { useState } from "react";

import Link from "next/link";

export const Newsletter: React.FC = () => {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch(`${API_BASE_URL}/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (!res.ok) {
        throw new Error("Failed to subscribe. Please try again.");
      }

      setSubscribed(true);
      setEmail("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-14 bg-paper border-t border-line">
      <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-6 lg:px-8">
        <div className="border border-line rounded-2xl px-10 py-12 md:px-16 md:py-14 flex flex-col md:flex-row items-center justify-between gap-10 bg-white">
          <div className="max-w-md">
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-navy leading-tight">
              Stay connected with our work.
            </h2>
            <p className="text-[14px] text-ink-soft mt-3 leading-relaxed">
              Subscribe to our monthly dispatch to receive field updates, photos, and financial reports, or ask us a question directly.
            </p>
            <div className="mt-4">
              <Link
                href="/contact"
                className="inline-flex items-center text-xs font-semibold text-navy hover:text-gold transition-colors"
              >
                Have questions? Contact our team →
              </Link>
            </div>
          </div>

          <div className="w-full max-w-sm">
            {subscribed ? (
              <p className="text-sm text-teal font-medium px-4 py-3 rounded-xl border border-teal/20 bg-teal/5">
                You&apos;re in. Thank you for subscribing.
              </p>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="flex flex-col sm:flex-row gap-3"
              >
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  className="flex-1 rounded-xl border border-line px-4 py-3 text-sm text-navy placeholder-ink-soft bg-white focus:outline-none focus:ring-2 focus:ring-teal/25 transition"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-navy hover:bg-navy-deep text-white px-6 py-3 rounded-xl font-semibold text-sm transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 shrink-0"
                >
                  {loading ? "Sending…" : "Subscribe"}
                </button>
              </form>
            )}
            {errorMsg && (
              <p className="text-sm text-red-600 mt-2">{errorMsg}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
