"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart, Receipt, AlertCircle, XOctagon } from "lucide-react";

import { formatCurrency, apiFetch, API_BASE_URL } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export interface MyDonation {
  id: string;
  amount: number;
  currency: string;
  status: string;
  isMonthly: boolean;
  createdAt: string;
  project: { title: string } | null;
  receipt: { receiptNumber: string; pdfUrl: string } | null;
  subscription: { id: string; status: string } | null;
}

interface Props {
  donations: MyDonation[];
  loading: boolean;
  error: boolean;
}

export function DonationHistory({ donations, loading, error }: Props) {
  const { accessToken } = useAuth();
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const handleCancel = async (subId: string) => {
    if (!window.confirm("Are you sure you want to cancel this monthly recurring pledge?")) {
      return;
    }
    setCancellingId(subId);
    try {
      await apiFetch(`/me/subscriptions/${subId}`, { method: "DELETE" }, accessToken);
      alert("Monthly recurring pledge has been successfully cancelled.");
      window.location.reload();
    } catch (err: any) {
      alert(err.message || "Failed to cancel subscription. Please try again.");
    } finally {
      setCancellingId(null);
    }
  };

  const handleDownloadReceipt = async (donationId: string, receiptNumber: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/me/donations/${donationId}/receipt`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (!res.ok) throw new Error("Could not download receipt");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${receiptNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      alert("Failed to download receipt PDF. Please try again.");
    }
  };

  return (
    <section className="bg-white border border-line rounded-2xl p-6 md:p-8 shadow-diffused space-y-5">
      <div className="flex items-center gap-2">
        <Heart className="h-5 w-5 text-teal" />
        <h2 className="text-lg font-serif font-semibold text-navy">Donation History</h2>
      </div>

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-[68px] rounded-xl border border-line bg-paper-dim/60 animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div className="flex items-center gap-2 p-4 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Could not load your donation history. Please refresh the page.
        </div>
      ) : donations.length === 0 ? (
        <p className="text-sm text-ink-soft">
          You haven&apos;t made a donation yet.{" "}
          <Link href="/donate" className="text-teal font-semibold hover:underline">
            Make your first contribution
          </Link>
          .
        </p>
      ) : (
        <div className="space-y-3">
          {donations.map((d) => (
            <div
              key={d.id}
              className="flex items-center justify-between gap-4 border border-line rounded-xl p-4 flex-wrap hover:border-navy/15 transition-colors"
            >
              <div>
                <p className="font-semibold text-navy text-sm">
                  {formatCurrency(d.amount)}
                  {d.isMonthly && (
                    <span className="ml-2 text-[10px] font-mono uppercase tracking-wider text-teal bg-teal/10 px-2 py-0.5 rounded-full">
                      Monthly
                    </span>
                  )}
                </p>
                <p className="text-xs text-ink-soft mt-1">
                  {d.project?.title || "General Fund"} &middot;{" "}
                  {new Date(d.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`text-[10px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded-full ${
                    d.status === "SUCCESS"
                      ? "bg-teal/10 text-teal"
                      : "bg-gold/10 text-gold-deep"
                  }`}
                >
                  {d.status}
                </span>
                {d.receipt && (
                  <button
                    onClick={() => handleDownloadReceipt(d.id, d.receipt!.receiptNumber)}
                    className="flex items-center gap-1.5 text-xs font-semibold text-navy hover:text-teal"
                  >
                    <Receipt className="h-3.5 w-3.5" />
                    Receipt
                  </button>
                )}
                {d.isMonthly && d.subscription && d.subscription.status !== "CANCELLED" && (
                  <button
                    disabled={cancellingId === d.subscription.id}
                    onClick={() => handleCancel(d.subscription!.id)}
                    className="flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-800 disabled:opacity-50"
                  >
                    <XOctagon className="h-3.5 w-3.5" />
                    {cancellingId === d.subscription.id ? "Cancelling..." : "Cancel Pledge"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
