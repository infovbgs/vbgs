"use client";

import React, { useEffect, useState } from "react";
import { MessageSquareQuote, CheckCircle2, Clock, XCircle, Pencil } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, ApiError } from "@/lib/api";

interface MyReview {
  id: string;
  quote: string;
  role: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
}

const statusMeta: Record<MyReview["status"], { label: string; icon: React.ElementType; className: string }> = {
  PENDING: {
    label: "Pending review by our team",
    icon: Clock,
    className: "bg-gold/10 text-gold-deep border-gold/25",
  },
  APPROVED: {
    label: "Live on our home page",
    icon: CheckCircle2,
    className: "bg-teal/10 text-teal border-teal/25",
  },
  REJECTED: {
    label: "Not approved for publishing",
    icon: XCircle,
    className: "bg-red-50 text-red-600 border-red-100",
  },
};

// Shared by the /account page and the home page testimonials section - lets
// a logged-in user submit or edit the single review tied to their account.
// Role (Donor / Monthly Donor / Volunteer / Community Member) is never
// entered by the user - the backend derives it from their actual donation
// and volunteer history at submission time.
export function ReviewPanel({ compact = false }: { compact?: boolean }) {
  const { accessToken, isAuthenticated } = useAuth();
  const [review, setReview] = useState<MyReview | null | undefined>(undefined);
  const [quote, setQuote] = useState("");
  const [editing, setEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!isAuthenticated || !accessToken) return;
    let active = true;
    apiFetch<MyReview | null>("/reviews/me", {}, accessToken)
      .then((data) => {
        if (!active) return;
        setReview(data);
        if (data) setQuote(data.quote);
      })
      .catch(() => {
        if (active) setReview(null);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated, accessToken]);

  if (!isAuthenticated || review === undefined) return null;

  const showForm = !review || editing;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quote.trim().length < 10) {
      setErrorMsg("Please share at least a couple of sentences (10+ characters).");
      return;
    }
    setSubmitting(true);
    setErrorMsg("");
    try {
      const data = await apiFetch<MyReview>(
        "/reviews",
        { method: "POST", body: JSON.stringify({ quote: quote.trim() }) },
        accessToken,
      );
      setReview(data);
      setEditing(false);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "Could not submit your review.");
    } finally {
      setSubmitting(false);
    }
  };

  const statusBlock = review && !editing && (
    <div className="space-y-3">
      {(() => {
        const meta = statusMeta[review.status];
        const Icon = meta.icon;
        return (
          <div
            className={`inline-flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-lg border ${meta.className}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {meta.label}
          </div>
        );
      })()}
      <p className="text-sm text-ink italic leading-relaxed border-l-2 border-gold/40 pl-3">
        &ldquo;{review.quote}&rdquo;
      </p>
      {review.role && (
        <p className="text-[11px] font-mono uppercase tracking-wider text-ink-soft">
          Shown as: {review.role}
        </p>
      )}
      <button
        onClick={() => setEditing(true)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal hover:underline"
      >
        <Pencil className="h-3.5 w-3.5" />
        Edit your review
      </button>
    </div>
  );

  const form = showForm && (
    <form onSubmit={handleSubmit} className="space-y-3">
      {errorMsg && (
        <div className="p-3 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700">
          {errorMsg}
        </div>
      )}
      <textarea
        value={quote}
        onChange={(e) => setQuote(e.target.value)}
        maxLength={500}
        rows={4}
        placeholder="Tell us about your experience with VBGS Charitable Trust..."
        className="w-full rounded-xl border border-line px-4 py-3 text-sm text-navy placeholder-ink-soft bg-white focus:outline-none focus:ring-2 focus:ring-teal/25 transition resize-none"
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] text-ink-soft font-mono">{quote.length}/500</p>
        {review && editing && (
          <button
            type="button"
            onClick={() => {
              setEditing(false);
              setQuote(review.quote);
              setErrorMsg("");
            }}
            className="text-xs font-semibold text-ink-soft hover:text-ink"
          >
            Cancel
          </button>
        )}
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-navy hover:bg-navy-deep text-white px-6 py-3 rounded-xl font-semibold text-sm transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 shrink-0"
      >
        {submitting ? "Submitting…" : review ? "Resubmit for Review" : "Submit Review"}
      </button>
    </form>
  );

  if (compact) {
    return (
      <section className="border border-line rounded-2xl px-10 py-12 md:px-16 md:py-14 flex flex-col md:flex-row items-center justify-between gap-10 bg-white">
        <div className="max-w-md">
          <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-navy leading-tight">
            Share Your Experience
          </h2>
          <p className="text-[14px] text-ink-soft mt-3 leading-relaxed">
            Your story could inspire the next donor or volunteer. Approved reviews appear
            above for every signed-in visitor to see.
          </p>
        </div>

        <div className="w-full max-w-sm">
          {statusBlock}
          {form}
        </div>
      </section>
    );
  }

  return (
    <section className="bg-white border border-line rounded-2xl p-6 md:p-8 shadow-diffused space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal/10 border border-teal/20">
          <MessageSquareQuote className="h-5 w-5 text-teal" />
        </div>
        <h2 className="text-lg font-serif font-semibold text-navy">Share Your Experience</h2>
      </div>
      {statusBlock}
      {form}
    </section>
  );
}
