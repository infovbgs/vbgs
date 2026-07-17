"use client";
import { API_BASE_URL } from "@/lib/api";


import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Image as ImageIcon,
  Users,
  Mail,
  FileText,
  MessageSquareQuote,
  Bell,
  ArrowRight,
  Award,
  CheckCircle2,
} from "lucide-react";

interface Setting {
  id: string;
  key: string;
  value: string;
  description: string | null;
}

interface Stats {
  fundsRaised: number;
  childrenHelped: number;
  volunteers: number;
  villages: number;
}

interface AttentionCounts {
  pendingReviews: number;
  unreadContacts: number;
  unreadNotifications: number;
}

const EMPTY_ATTENTION: AttentionCounts = {
  pendingReviews: 0,
  unreadContacts: 0,
  unreadNotifications: 0,
};

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [attention, setAttention] = useState<AttentionCounts>(EMPTY_ATTENTION);
  const [settings, setSettings] = useState<Setting[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [updatingKey, setUpdatingKey] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const fetchStats = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/stats`);
      if (res.ok) {
        setStats(await res.json());
      }
    } catch {
      // ignore
    }
  };

  const fetchSettings = async () => {
    const token = sessionStorage.getItem("admin_token");
    try {
      const res = await fetch(`${API_BASE_URL}/admin/settings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setSettings(data);
        const valMap: Record<string, string> = {};
        data.forEach((item: Setting) => {
          valMap[item.key] = item.value;
        });
        setValues(valMap);
      }
    } catch {
      // ignore
    }
  };

  // Real, actionable counts of what's waiting on an admin today - the
  // dashboard's job is to answer "what needs me?", not decorate.
  const fetchAttentionCounts = async () => {
    const token = sessionStorage.getItem("admin_token");
    const headers = { Authorization: `Bearer ${token}` };
    try {
      const [reviewsRes, contactsRes, unreadRes] = await Promise.all([
        fetch(`${API_BASE_URL}/admin/reviews`, { headers }),
        fetch(`${API_BASE_URL}/admin/contacts`, { headers }),
        fetch(`${API_BASE_URL}/admin/notifications/unread-count`, { headers }),
      ]);

      const [reviews, contacts, unread] = await Promise.all([
        reviewsRes.ok ? reviewsRes.json() : [],
        contactsRes.ok ? contactsRes.json() : [],
        unreadRes.ok ? unreadRes.json() : { count: 0 },
      ]);

      setAttention({
        pendingReviews: Array.isArray(reviews)
          ? reviews.filter((r: { status: string }) => r.status === "PENDING").length
          : 0,
        unreadContacts: Array.isArray(contacts)
          ? contacts.filter((c: { isRead?: boolean }) => !c.isRead).length
          : 0,
        unreadNotifications: unread.count ?? 0,
      });
    } catch {
      // ignore - attention panel just shows zeros
    }
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) {
        setLoading(true);
        await Promise.all([fetchStats(), fetchSettings(), fetchAttentionCounts()]);
        setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleUpdateSetting = async (key: string) => {
    setUpdatingKey(key);
    setErrorMsg("");
    setSuccessMsg("");
    const token = sessionStorage.getItem("admin_token");

    try {
      const res = await fetch(`${API_BASE_URL}/admin/settings/${key}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ value: String(values[key]) }),
      });

      if (!res.ok) {
        throw new Error();
      }

      setSuccessMsg(`Successfully updated setting: ${key}`);
      const statsRes = await fetch(`${API_BASE_URL}/stats`);
      const statsData = await statsRes.json();
      setStats(statsData);
    } catch {
      setErrorMsg("Failed to update database override settings.");
    } finally {
      setUpdatingKey(null);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex items-center justify-center gap-3">
        <span className="h-2 w-2 rounded-full bg-gold animate-pulse" />
        <p className="font-mono text-xs text-ink-soft uppercase tracking-widest">
          Loading VBGS ecosystem ledger...
        </p>
      </div>
    );
  }

  const fmt = (n: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(n);

  const ledger = [
    { label: "Funds Raised", value: stats ? fmt(stats.fundsRaised) : "—" },
    { label: "Children Helped", value: stats ? stats.childrenHelped.toLocaleString("en-IN") : "—" },
    { label: "Villages Reached", value: stats ? stats.villages.toLocaleString("en-IN") : "—" },
  ];

  const attentionItems = [
    {
      label: "Pending reviews",
      count: attention.pendingReviews,
      href: "/admin/dashboard/reviews",
      icon: MessageSquareQuote,
    },
    {
      label: "Unread contact messages",
      count: attention.unreadContacts,
      href: "/admin/dashboard/contacts",
      icon: Mail,
    },
    {
      label: "Unread notifications",
      count: attention.unreadNotifications,
      href: "#",
      icon: Bell,
    },
  ];
  const totalAttention = attentionItems.reduce((sum, i) => sum + i.count, 0);

  const quickActions = [
    { name: "Write a field diary", href: "/admin/dashboard/stories", icon: BookOpen, desc: "Publish a new story" },
    { name: "Upload to gallery", href: "/admin/dashboard/gallery", icon: ImageIcon, desc: "Add photos or video" },
    { name: "Subscriber list", href: "/admin/dashboard/subscribers", icon: FileText, desc: "View the mailing journal" },
  ];

  return (
    <div className="space-y-10 font-sans text-ink">
      {/* Upper header */}
      <div>
        <h1 className="text-2xl font-serif font-semibold text-navy mt-1.5 leading-tight">Welcome back, Admin. Here&apos;s where things stand today.</h1>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl border border-teal/20 bg-teal/5 text-xs text-teal font-medium leading-relaxed">
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700 font-medium leading-relaxed">
          {errorMsg}
        </div>
      )}

      {/* Signature element: a real, honest ledger of the trust's own numbers -
          styled like a bank statement, in keeping with "Trust, Transparency
          & Impact". Every figure here is live data, nothing fabricated. */}
      <div className="rounded-2xl bg-navy overflow-hidden shadow-diffused">
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-white/10">
          {ledger.map((item) => (
            <div key={item.label} className="px-5 sm:px-6 py-6">
              <p className="font-mono text-2xl sm:text-3xl font-bold text-white tabular-nums tracking-tight">
                {item.value}
              </p>
              <p className="font-mono text-[10px] uppercase tracking-widest text-gold/80 mt-1.5">
                {item.label}
              </p>
            </div>
          ))}
        </div>
        <div className="px-5 sm:px-6 py-2.5 border-t border-white/10 bg-white/3 flex items-center justify-between gap-3">
          <p className="font-mono text-[9px] sm:text-[10px] text-white/40 uppercase tracking-widest">
            Live ledger &middot; updates as gifts are recorded
          </p>
          <a
            href="#overrides"
            className="font-mono text-[9px] sm:text-[10px] text-gold hover:text-gold-deep uppercase tracking-widest shrink-0"
          >
            Adjust overrides →
          </a>
        </div>
      </div>

      {/* Needs Attention + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-line rounded-2xl p-6 shadow-diffused">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-bold text-ink uppercase tracking-wide">Needs your attention</h2>
            {totalAttention > 0 && (
              <span className="font-mono text-[10px] font-bold text-white bg-gold-deep px-2 py-0.5 rounded-full">
                {totalAttention}
              </span>
            )}
          </div>

          {totalAttention === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <CheckCircle2 className="h-6 w-6 text-teal mb-2" />
              <p className="text-xs text-ink-soft">All caught up. Nothing pending review.</p>
            </div>
          ) : (
            <div className="space-y-1">
              {attentionItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="flex items-center justify-between px-3 py-3 rounded-xl hover:bg-paper-dim transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                          item.count > 0 ? "bg-gold/15 text-gold-deep" : "bg-paper-dim text-ink-soft"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="text-sm text-ink font-medium">{item.label}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-sm font-bold text-navy">{item.count}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-ink-soft group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white border border-line rounded-2xl p-6 shadow-diffused">
          <h2 className="text-sm font-bold text-ink uppercase tracking-wide mb-5">Quick actions</h2>
          <div className="space-y-1">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className="flex items-center justify-between px-3 py-3 rounded-xl hover:bg-paper-dim transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-paper-dim text-navy flex items-center justify-center shrink-0 group-hover:bg-navy group-hover:text-white transition-colors">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <span className="text-sm text-ink font-medium block">{action.name}</span>
                      <span className="text-[11px] text-ink-soft">{action.desc}</span>
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-ink-soft group-hover:translate-x-0.5 transition-transform shrink-0" />
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Settings Override Form panel */}
      <div id="overrides" className="bg-white border border-line rounded-2xl p-6 md:p-8 shadow-diffused">
        <div className="border-b border-line pb-4 mb-6 flex items-center gap-2.5">
          <Award className="text-gold-deep" size={18} />
          <div>
            <h3 className="text-[14.5px] font-bold text-ink">
              Platform counter overrides
            </h3>
            <p className="text-[11px] text-ink-soft mt-0.5">
              Tweak statistics overrides on the public home page strip. Human-centered defaults will be upserted.
            </p>
          </div>
        </div>

        <div className="space-y-6">
          {settings.map((item) => (
            <div
              key={item.key}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-5 last:border-b-0 last:pb-0"
            >
              <div className="space-y-1">
                <span className="text-[10px] font-mono font-bold text-navy uppercase tracking-wider bg-paper-dim border border-line px-2 py-0.5 rounded-md">
                  {item.key}
                </span>
                <p className="text-[12px] text-ink-soft leading-relaxed mt-1">
                  {item.description || "Platform counter baseline override value."}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="number"
                  value={values[item.key] || ""}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, [item.key]: e.target.value }))
                  }
                  className="w-32 rounded-xl border border-line bg-paper-dim/40 px-3.5 py-2 text-sm font-semibold text-ink outline-none focus:border-navy focus:bg-white focus:ring-4 focus:ring-navy/5 transition duration-200"
                />
                <button
                  onClick={() => handleUpdateSetting(item.key)}
                  disabled={updatingKey === item.key}
                  className="bg-navy hover:bg-navy-deep text-white px-4 py-2.5 rounded-xl font-mono text-[10px] font-bold uppercase tracking-widest transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 shadow-sm"
                >
                  {updatingKey === item.key ? "Saving..." : "Update"}
                </button>
              </div>
            </div>
          ))}

          {settings.length === 0 && (
            <p className="text-xs text-ink-soft text-center py-4">
              No custom setting override values found in the database.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
