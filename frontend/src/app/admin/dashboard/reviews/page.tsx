"use client";
import { API_BASE_URL } from "@/lib/api";


import React, { useEffect, useState } from "react";
import { Check, X, Trash2 } from "lucide-react";

interface AdminReview {
  id: string;
  name: string;
  role: string | null;
  quote: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
  user: { email: string };
}

const TABS: Array<{ key: "ALL" | "PENDING" | "APPROVED" | "REJECTED"; label: string }> = [
  { key: "ALL", label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "APPROVED", label: "Approved" },
  { key: "REJECTED", label: "Rejected" },
];

export default function AdminReviewsPanel() {
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("ALL");
  const [actingId, setActingId] = useState<string | null>(null);

  const fetchReviews = async () => {
    setLoading(true);
    setErrorMsg("");
    const token = sessionStorage.getItem("admin_token");

    try {
      const res = await fetch(`${API_BASE_URL}/admin/reviews`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        throw new Error("Failed to load reviews.");
      }
      const data = await res.json();
      setReviews(data);
    } catch {
      setErrorMsg("Failed to retrieve reviews from the server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) {
        fetchReviews();
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const updateStatus = async (id: string, status: "APPROVED" | "REJECTED") => {
    setActingId(id);
    const token = sessionStorage.getItem("admin_token");
    try {
      const res = await fetch(`${API_BASE_URL}/admin/reviews/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
      setReviews((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r)),
      );
    } catch {
      setErrorMsg("Could not update this review. Please try again.");
    } finally {
      setActingId(null);
    }
  };

  const deleteReview = async (id: string) => {
    setActingId(id);
    const token = sessionStorage.getItem("admin_token");
    try {
      const res = await fetch(`${API_BASE_URL}/admin/reviews/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      setReviews((prev) => prev.filter((r) => r.id !== id));
    } catch {
      setErrorMsg("Could not delete this review. Please try again.");
    } finally {
      setActingId(null);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center">
        <p className="font-mono text-xs text-ink-soft uppercase tracking-wider animate-pulse">
          Loading reviews...
        </p>
      </div>
    );
  }

  const visible = tab === "ALL" ? reviews : reviews.filter((r) => r.status === tab);

  return (
    <div className="space-y-8 font-sans text-ink">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <p className="font-mono text-[10px] font-bold tracking-widest text-gold-deep uppercase">
            Community
          </p>
          <h1 className="text-3xl font-serif font-semibold text-navy mt-1.5 leading-tight">
            Reviews & Testimonials
          </h1>
          <p className="mt-2 text-xs text-ink-soft max-w-xl">
            Approve reviews submitted by logged-in users before they appear on the home page.
          </p>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-mono font-bold text-ink-soft uppercase tracking-widest bg-white border border-line px-3 py-1.5 rounded-full">
          {reviews.length} total
        </span>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700 leading-relaxed font-semibold">
          {errorMsg}
        </div>
      )}

      <div className="flex items-center gap-2 border-b border-line pb-3">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              tab === t.key
                ? "bg-navy text-white"
                : "text-ink-soft hover:bg-paper-dim"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {visible.map((item) => {
          const initials = item.name ? item.name.slice(0, 2).toUpperCase() : "US";
          const acting = actingId === item.id;
          return (
            <div
              key={item.id}
              className="bg-white border border-line rounded-2xl p-6 shadow-diffused hover:border-navy/15 transition-all duration-300"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-paper-dim text-navy font-bold text-xs flex items-center justify-center border border-line">
                    {initials}
                  </div>
                  <div>
                    <h3 className="font-bold text-ink text-sm">{item.name}</h3>
                    <p className="text-[11px] text-ink-soft font-mono mt-0.5">
                      {item.user?.email} {item.role ? `· ${item.role}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 sm:self-start">
                  <span
                    className={`text-[10px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded-full ${
                      item.status === "APPROVED"
                        ? "bg-teal/10 text-teal"
                        : item.status === "REJECTED"
                          ? "bg-red-50 text-red-600"
                          : "bg-gold/10 text-gold-deep"
                    }`}
                  >
                    {item.status}
                  </span>
                  <span className="text-[10px] text-ink-soft font-mono">
                    {new Date(item.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>

              <div className="bg-paper-dim/50 rounded-xl p-4 border border-line text-[13px] text-ink-soft leading-relaxed font-serif mb-4">
                &ldquo;{item.quote}&rdquo;
              </div>

              <div className="flex items-center gap-2">
                {item.status !== "APPROVED" && (
                  <button
                    disabled={acting}
                    onClick={() => updateStatus(item.id, "APPROVED")}
                    className="flex items-center gap-1.5 text-xs font-semibold text-teal border border-teal/30 bg-teal/5 hover:bg-teal/10 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Approve
                  </button>
                )}
                {item.status !== "REJECTED" && (
                  <button
                    disabled={acting}
                    onClick={() => updateStatus(item.id, "REJECTED")}
                    className="flex items-center gap-1.5 text-xs font-semibold text-gold-deep border border-gold/30 bg-gold/5 hover:bg-gold/10 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" />
                    Reject
                  </button>
                )}
                <button
                  disabled={acting}
                  onClick={() => deleteReview(item.id)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-red-600 border border-red-100 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          );
        })}

        {visible.length === 0 && (
          <div className="bg-white border border-dashed border-line rounded-2xl p-14 text-center text-ink-soft text-xs">
            No reviews in this category.
          </div>
        )}
      </div>
    </div>
  );
}
