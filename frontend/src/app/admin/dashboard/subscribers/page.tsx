"use client";
import { API_BASE_URL } from "@/lib/api";


import React, { useEffect, useState } from "react";
import { Mail, Send, ChevronDown, ChevronUp } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface Subscriber {
  id: string;
  email: string;
  active: boolean;
  createdAt: string;
}

export default function AdminSubscribersPanel() {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [triggering, setTriggering] = useState(false);
  const [triggerSuccess, setTriggerSuccess] = useState("");
  const [triggerError, setTriggerError] = useState("");

  const fetchSubscribers = async () => {
    setLoading(true);
    setErrorMsg("");
    const token = sessionStorage.getItem("admin_token");

    try {
      const res = await fetch(`${API_BASE_URL}/admin/subscribers`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error("Failed to load subscriber list.");
      }

      const data = await res.json();
      setSubscribers(data);
    } catch {
      setErrorMsg("Failed to retrieve newsletter subscribers from the server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) {
        fetchSubscribers();
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleManualTrigger = async (type: "story" | "appeal", label: string) => {
    if (!confirm(`Are you sure you want to manually send the ${label} newsletter now?`)) {
      return;
    }
    setTriggering(true);
    setTriggerSuccess("");
    setTriggerError("");
    const token = sessionStorage.getItem("admin_token");

    const endpoint = type === "story" ? "send-story" : "send-appeal";

    try {
      const res = await fetch(`${API_BASE_URL}/admin/newsletter/${endpoint}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) throw new Error();
      const data = await res.json();
      setTriggerSuccess(`Successfully dispatched ${label} newsletter to ${data.sent} subscriber(s).`);
    } catch {
      setTriggerError(`Failed to send ${label} newsletter. Please check backend logs.`);
    } finally {
      setTriggering(false);
    }
  };

  const activeCount = subscribers.filter((s) => s.active).length;

  if (loading) {
    return (
      <div className="py-12 text-center">
        <p className="font-mono text-xs text-ink-soft uppercase tracking-wider animate-pulse">
          Loading subscriber list...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 font-sans text-ink">
      {/* Title */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] font-bold tracking-widest text-gold-deep uppercase">
            Ecosystem Reach
          </p>
          <h1 className="text-3xl font-serif font-semibold text-navy mt-1.5 leading-tight">
            Newsletter Subscriptions
          </h1>
          <p className="mt-2 text-xs text-ink-soft max-w-xl">
            View all community members subscribed to receiving operational updates.
          </p>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-mono font-bold text-ink-soft uppercase tracking-widest bg-white border border-line px-3 py-1.5 rounded-full">
          {subscribers.length} total
        </span>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700 leading-relaxed font-semibold">
          {errorMsg}
        </div>
      )}

      {/* Manual Newsletter Triggers */}
      <div className="bg-white border border-line rounded-2xl shadow-diffused p-6 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-ink flex items-center gap-2">
            <Send size={15} className="text-teal" />
            Manual Newsletter Triggers
          </h2>
          <p className="text-xs text-ink-soft mt-0.5">
            Manually trigger the scheduled monthly newsletters to all {activeCount} active subscribers.
          </p>
        </div>

        {triggerSuccess && (
          <div className="p-3 rounded-xl border border-teal/20 bg-teal/5 text-xs text-teal font-semibold">
            {triggerSuccess}
          </div>
        )}
        {triggerError && (
          <div className="p-3 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700 font-semibold">
            {triggerError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <button
            onClick={() => handleManualTrigger("story", "Day 5 (Story)")}
            disabled={triggering || activeCount === 0}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-semibold text-white bg-navy hover:bg-navy-deep disabled:opacity-50 transition-colors"
          >
            Send Day 5 Story
          </button>
          <button
            onClick={() => handleManualTrigger("appeal", "Day 15 (Projects Appeal)")}
            disabled={triggering || activeCount === 0}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-semibold text-white bg-navy hover:bg-navy-deep disabled:opacity-50 transition-colors"
          >
            Send Day 15 Appeal
          </button>
          <button
            onClick={() => handleManualTrigger("appeal", "Day 25 (Projects Appeal)")}
            disabled={triggering || activeCount === 0}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-semibold text-white bg-navy hover:bg-navy-deep disabled:opacity-50 transition-colors"
          >
            Send Day 25 Appeal
          </button>
        </div>
      </div>

      {/* Mobile Card List */}
      <div className="block lg:hidden space-y-4">
        {subscribers.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-line rounded-xl p-4 shadow-diffused flex flex-col gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="h-7 w-7 rounded-lg bg-paper-dim text-navy flex items-center justify-center shrink-0">
                <Mail size={13} />
              </div>
              <span className="text-sm font-semibold text-ink break-all">
                {item.email}
              </span>
            </div>
            <div className="flex justify-between items-center text-xs border-t border-line/40 pt-2.5">
              <span className="text-ink-soft font-mono">
                {new Date(item.createdAt).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
              <StatusBadge tone={item.active ? "success" : "neutral"}>
                {item.active ? "Active" : "Inactive"}
              </StatusBadge>
            </div>
          </div>
        ))}
        {subscribers.length === 0 && (
          <div className="bg-white border border-line rounded-xl p-8 text-center text-ink-soft text-xs shadow-diffused">
            No newsletter subscribers found in the database.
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
                  Subscriber Email
                </th>
                <th className="px-6 py-4 text-[10px] font-mono font-bold text-ink-soft uppercase tracking-widest">
                  Subscription Date
                </th>
                <th className="px-6 py-4 text-[10px] font-mono font-bold text-ink-soft uppercase tracking-widest">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {subscribers.map((item) => (
                <tr key={item.id} className="hover:bg-paper-dim/40 transition-colors">
                  <td className="px-6 py-3.5 flex items-center gap-3">
                    <div className="h-7 w-7 rounded-lg bg-paper-dim text-navy flex items-center justify-center shrink-0">
                      <Mail size={13} />
                    </div>
                    <span className="text-sm font-semibold text-ink">{item.email}</span>
                  </td>
                  <td className="px-6 py-3.5 text-xs text-ink-soft font-mono">
                    {new Date(item.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="px-6 py-3.5">
                    <StatusBadge tone={item.active ? "success" : "neutral"}>
                      {item.active ? "Active" : "Inactive"}
                    </StatusBadge>
                  </td>
                </tr>
              ))}

              {subscribers.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-14 text-center text-ink-soft text-xs">
                    No newsletter subscribers found in the database.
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
