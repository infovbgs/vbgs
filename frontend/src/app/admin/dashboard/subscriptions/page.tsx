"use client";
import { API_BASE_URL } from "@/lib/api";


import React, { useEffect, useState } from "react";
import { Repeat } from "lucide-react";
import { StatusBadge, type StatusTone } from "@/components/ui/StatusBadge";
import { formatCurrency } from "@/lib/api";

interface Subscription {
  id: string;
  amount: number;
  currency: string;
  status: string;
  donorName: string;
  donorEmail: string;
  donorPhone: string | null;
  project: { title: string } | null;
  createdAt: string;
}

const STATUS_TONE: Record<string, StatusTone> = {
  ACTIVE: "success",
  CREATED: "neutral",
  PAUSED: "warning",
  HALTED: "warning",
  COMPLETED: "neutral",
  CANCELLED: "danger",
};


export default function AdminSubscriptionsPanel() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const fetchSubscriptions = async () => {
    setLoading(true);
    setErrorMsg("");
    const token = sessionStorage.getItem("admin_token");

    try {
      const res = await fetch(`${API_BASE_URL}/admin/subscriptions`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error("Failed to load monthly pledges.");
      }

      const data = await res.json();
      setSubscriptions(data);
    } catch {
      setErrorMsg("Failed to retrieve monthly pledges from the server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) {
        fetchSubscriptions();
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleCancel = async (id: string) => {
    if (!confirm("Cancel this monthly pledge? The donor will no longer be charged.")) {
      return;
    }
    setCancellingId(id);
    const token = sessionStorage.getItem("admin_token");

    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/subscriptions/${id}/cancel`,
        {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (!res.ok) {
        throw new Error();
      }
      await fetchSubscriptions();
    } catch {
      setErrorMsg("Failed to cancel this pledge. Please try again.");
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center">
        <p className="font-mono text-xs text-ink-soft uppercase tracking-wider animate-pulse">
          Loading monthly pledges...
        </p>
      </div>
    );
  }

  const activeCount = subscriptions.filter((s) => s.status === "ACTIVE").length;

  return (
    <div className="space-y-8 font-sans text-ink">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] font-bold tracking-widest text-gold-deep uppercase">
            Recurring Support
          </p>
          <h1 className="text-3xl font-serif font-semibold text-navy mt-1.5 leading-tight">
            Monthly Pledges
          </h1>
          <p className="mt-2 text-xs text-ink-soft max-w-xl">
            Donors who authorized a recurring monthly donation via Razorpay
            Subscriptions. Cancelling here stops all future charges.
          </p>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-mono font-bold text-ink-soft uppercase tracking-widest bg-white border border-line px-3 py-1.5 rounded-full">
          {activeCount} active
        </span>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700 leading-relaxed font-semibold">
          {errorMsg}
        </div>
      )}

      {/* Mobile Card List */}
      <div className="block lg:hidden space-y-4">
        {subscriptions.map((sub) => (
          <div
            key={sub.id}
            className="bg-white border border-line rounded-xl p-4 shadow-diffused flex flex-col gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="h-7 w-7 rounded-lg bg-paper-dim text-navy flex items-center justify-center shrink-0">
                <Repeat size={13} />
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">{sub.donorName}</p>
                <p className="text-xs text-ink-soft">{sub.donorEmail}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-y-2.5 text-xs border-t border-line/40 pt-2.5">
              <div className="flex flex-col">
                <span className="text-[10px] font-mono text-ink-soft uppercase tracking-wider">Amount / Month</span>
                <span className="font-mono font-semibold text-ink mt-0.5">{formatCurrency(sub.amount, sub.currency)}</span>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-[10px] font-mono text-ink-soft uppercase tracking-wider">Status</span>
                <div className="mt-0.5">
                  <StatusBadge tone={STATUS_TONE[sub.status] ?? "neutral"}>
                    {sub.status}
                  </StatusBadge>
                </div>
              </div>
              <div className="flex flex-col col-span-2">
                <span className="text-[10px] font-mono text-ink-soft uppercase tracking-wider">Allocated Project</span>
                <span className="text-ink-soft mt-0.5">{sub.project?.title ?? "General Pool"}</span>
              </div>
            </div>
            {sub.status !== "CANCELLED" && sub.status !== "COMPLETED" && (
              <div className="border-t border-line/40 pt-2.5 flex justify-end">
                <button
                  onClick={() => handleCancel(sub.id)}
                  disabled={cancellingId === sub.id}
                  className="text-xs font-semibold text-red-600 hover:text-red-700 disabled:opacity-50 transition-colors"
                >
                  {cancellingId === sub.id ? "Cancelling..." : "Cancel Pledge"}
                </button>
              </div>
            )}
          </div>
        ))}
        {subscriptions.length === 0 && (
          <div className="bg-white border border-line rounded-xl p-8 text-center text-ink-soft text-xs shadow-diffused">
            No monthly pledges found in the database.
          </div>
        )}
      </div>

      {/* Desktop Table View */}
      <div className="hidden lg:block bg-white border border-line rounded-2xl overflow-hidden shadow-diffused">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-paper-dim border-b border-line">
                <th className="px-6 py-4 text-[10px] font-mono font-bold text-ink-soft uppercase tracking-widest">
                  Donor
                </th>
                <th className="px-6 py-4 text-[10px] font-mono font-bold text-ink-soft uppercase tracking-widest">
                  Amount / Month
                </th>
                <th className="px-6 py-4 text-[10px] font-mono font-bold text-ink-soft uppercase tracking-widest">
                  Project
                </th>
                <th className="px-6 py-4 text-[10px] font-mono font-bold text-ink-soft uppercase tracking-widest">
                  Status
                </th>
                <th className="px-6 py-4 text-[10px] font-mono font-bold text-ink-soft uppercase tracking-widest">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {subscriptions.map((sub) => (
                <tr key={sub.id} className="hover:bg-paper-dim/40 transition-colors">
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="h-7 w-7 rounded-lg bg-paper-dim text-navy flex items-center justify-center shrink-0">
                        <Repeat size={13} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-ink">{sub.donorName}</p>
                        <p className="text-xs text-ink-soft">{sub.donorEmail}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-3.5 text-sm font-mono font-semibold text-ink">
                    {formatCurrency(sub.amount, sub.currency)}
                  </td>
                  <td className="px-6 py-3.5 text-xs text-ink-soft">
                    {sub.project?.title ?? "General Pool"}
                  </td>
                  <td className="px-6 py-3.5">
                    <StatusBadge tone={STATUS_TONE[sub.status] ?? "neutral"}>
                      {sub.status}
                    </StatusBadge>
                  </td>
                  <td className="px-6 py-3.5">
                    {sub.status !== "CANCELLED" && sub.status !== "COMPLETED" && (
                      <button
                        onClick={() => handleCancel(sub.id)}
                        disabled={cancellingId === sub.id}
                        className="text-xs font-semibold text-red-600 hover:text-red-700 disabled:opacity-50 transition-colors"
                      >
                        {cancellingId === sub.id ? "Cancelling..." : "Cancel"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}

              {subscriptions.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-14 text-center text-ink-soft text-xs">
                    No monthly pledges found in the database.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
