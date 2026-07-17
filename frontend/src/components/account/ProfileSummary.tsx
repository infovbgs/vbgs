"use client";

import React, { useState } from "react";
import { Pencil, Check, X as XIcon, Mail, Phone, CalendarDays } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, ApiError, formatCurrency } from "@/lib/api";

interface DonationStats {
  totalDonated: number;
  donationCount: number;
  monthlyCount: number;
}


const getInitials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

export function ProfileSummary({ stats }: { stats: DonationStats }) {
  const { user, accessToken, updateUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!user) return null;

  const startEdit = () => {
    setName(user.name || "");
    setPhone(user.phone || "");
    setErrorMsg("");
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");
    try {
      const updated = await apiFetch<{ name: string; phone: string }>(
        "/auth/me",
        { method: "PATCH", body: JSON.stringify({ name: name.trim(), phone: phone.trim() }) },
        accessToken,
      );
      updateUser({ name: updated.name, phone: updated.phone });
      setEditing(false);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "Could not save your changes.");
    } finally {
      setSaving(false);
    }
  };

  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
    : null;

  return (
    <section className="bg-white border border-line rounded-2xl shadow-diffused overflow-hidden">
      <div className="bg-navy px-6 md:px-8 py-8 relative">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gold/15 border border-gold/30 text-gold text-xl font-serif font-bold">
            {getInitials(user.name)}
          </div>
          <div className="min-w-0">
            <h1 className="text-xl md:text-2xl font-serif font-semibold text-white truncate">
              {user.name}
            </h1>
            {memberSince && (
              <p className="text-[12px] text-white/60 mt-1 flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" />
                Member since {memberSince}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-3 divide-x divide-line border-b border-line bg-paper-dim/40">
        <div className="px-4 py-4 text-center">
          <p className="text-lg md:text-xl font-serif font-semibold text-navy">
            {formatCurrency(stats.totalDonated)}
          </p>
          <p className="text-[10px] font-mono uppercase tracking-widest text-ink-soft mt-1">
            Total Donated
          </p>
        </div>
        <div className="px-4 py-4 text-center">
          <p className="text-lg md:text-xl font-serif font-semibold text-navy">
            {stats.donationCount}
          </p>
          <p className="text-[10px] font-mono uppercase tracking-widest text-ink-soft mt-1">
            Donations
          </p>
        </div>
        <div className="px-4 py-4 text-center">
          <p className="text-lg md:text-xl font-serif font-semibold text-navy">
            {stats.monthlyCount}
          </p>
          <p className="text-[10px] font-mono uppercase tracking-widest text-ink-soft mt-1">
            Monthly Pledges
          </p>
        </div>
      </div>

      {/* Contact details / edit form */}
      <div className="px-6 md:px-8 py-6">
        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        {editing ? (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-navy uppercase tracking-wider">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink outline-none focus:border-teal focus:ring-2 focus:ring-teal/10"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-navy uppercase tracking-wider">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink outline-none focus:border-teal focus:ring-2 focus:ring-teal/10"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-1.5 bg-navy hover:bg-navy-deep text-white px-4 py-2 rounded-xl font-semibold text-xs transition-colors disabled:opacity-60"
              >
                <Check className="h-3.5 w-3.5" />
                {saving ? "Saving..." : "Save Changes"}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="flex items-center gap-1.5 border border-line px-4 py-2 rounded-xl font-semibold text-xs text-ink-soft hover:bg-paper-dim transition-colors"
              >
                <XIcon className="h-3.5 w-3.5" />
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="space-y-2">
              <p className="flex items-center gap-2 text-sm text-ink">
                <Mail className="h-4 w-4 text-ink-soft" />
                {user.email}
              </p>
              <p className="flex items-center gap-2 text-sm text-ink">
                <Phone className="h-4 w-4 text-ink-soft" />
                {user.phone || <span className="text-ink-soft italic">Not provided</span>}
              </p>
            </div>
            <button
              onClick={startEdit}
              className="flex items-center gap-1.5 text-xs font-semibold text-teal hover:underline"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Profile
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
