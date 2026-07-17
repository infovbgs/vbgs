"use client";
import { API_BASE_URL } from "@/lib/api";


import React, { useEffect, useState } from "react";
import { Pencil, Check, X as XIcon, Mail, ShieldCheck, CalendarDays, KeyRound, CheckCircle2 } from "lucide-react";

interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  createdAt?: string;
}

const getInitials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

export default function AdminProfilePage() {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  useEffect(() => {
    const userStr = sessionStorage.getItem("admin_user");
    if (userStr) {
      try {
        const parsed = JSON.parse(userStr) as AdminUser;
        // sessionStorage is only reachable client-side post-mount, so this
        // one-time hydration can't be derived during render.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAdmin(parsed);
        setName(parsed.name || "");
      } catch {
        // ignore corrupt storage
      }
    }
    setLoading(false);
  }, []);

  const startEdit = () => {
    setName(admin?.name || "");
    setNameError("");
    setEditing(true);
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingName(true);
    setNameError("");
    try {
      const token = sessionStorage.getItem("admin_token");
      const res = await fetch(`${API_BASE_URL}/auth/admin/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          Array.isArray(data.message) ? data.message.join(", ") : data.message || "Could not save.",
        );
      }
      const updated = { ...admin, ...data } as AdminUser;
      setAdmin(updated);
      sessionStorage.setItem("admin_user", JSON.stringify(updated));
      setEditing(false);
    } catch (err) {
      setNameError(err instanceof Error ? err.message : "Could not save your changes.");
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess(false);

    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }

    setChangingPassword(true);
    try {
      const token = sessionStorage.getItem("admin_token");
      const res = await fetch(`${API_BASE_URL}/auth/admin/me/password`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          Array.isArray(data.message) ? data.message.join(", ") : data.message || "Could not change password.",
        );
      }
      setPasswordSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : "Could not change your password.");
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center">
        <p className="font-mono text-xs text-ink-soft uppercase tracking-wider animate-pulse">
          Loading profile...
        </p>
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="py-12 text-center">
        <p className="text-sm text-ink-soft">Could not load your admin profile.</p>
      </div>
    );
  }

  const memberSince = admin.createdAt
    ? new Date(admin.createdAt).toLocaleDateString("en-IN", { month: "long", year: "numeric" })
    : null;

  return (
    <div className="space-y-8 font-sans text-ink">
      <div>
        <p className="font-mono text-[10px] font-bold tracking-widest text-gold-deep uppercase">
          Administrator
        </p>
        <h1 className="text-3xl font-serif font-semibold text-navy mt-1.5 leading-tight">
          My Profile
        </h1>
        <p className="mt-2 text-xs text-ink-soft max-w-xl">
          Manage your administrator account details and password.
        </p>
      </div>

      {/* Profile summary */}
      <section className="bg-white border border-line rounded-2xl shadow-diffused overflow-hidden">
        <div className="bg-navy px-6 md:px-8 py-8">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gold/15 border border-gold/30 text-gold text-xl font-serif font-bold">
              {getInitials(admin.name)}
            </div>
            <div className="min-w-0">
              <h2 className="text-xl md:text-2xl font-serif font-semibold text-white truncate">
                {admin.name}
              </h2>
              <p className="text-[12px] text-white/60 mt-1 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" />
                {admin.role}
              </p>
            </div>
          </div>
        </div>

        <div className="px-6 md:px-8 py-6">
          {nameError && (
            <div className="mb-4 p-3 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700">
              {nameError}
            </div>
          )}

          {editing ? (
            <form onSubmit={handleSaveName} className="space-y-4 max-w-sm">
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
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={savingName}
                  className="flex items-center gap-1.5 bg-navy hover:bg-navy-deep text-white px-4 py-2 rounded-xl font-semibold text-xs transition-colors disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" />
                  {savingName ? "Saving..." : "Save Changes"}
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
                  {admin.email}
                </p>
                {memberSince && (
                  <p className="flex items-center gap-2 text-sm text-ink">
                    <CalendarDays className="h-4 w-4 text-ink-soft" />
                    Administrator since {memberSince}
                  </p>
                )}
              </div>
              <button
                onClick={startEdit}
                className="flex items-center gap-1.5 text-xs font-semibold text-teal hover:underline"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Name
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Change password */}
      <section className="bg-white border border-line rounded-2xl p-6 md:p-8 shadow-diffused space-y-5">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-teal" />
          <h2 className="text-lg font-serif font-semibold text-navy">Change Password</h2>
        </div>

        {passwordSuccess && (
          <div className="flex items-center gap-2 p-3 rounded-xl border border-teal/25 bg-teal/10 text-xs font-semibold text-teal">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Your password has been updated.
          </div>
        )}
        {passwordError && (
          <div className="p-3 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700">
            {passwordError}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-navy uppercase tracking-wider">
              Current Password
            </label>
            <input
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink outline-none focus:border-teal focus:ring-2 focus:ring-teal/10"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-navy uppercase tracking-wider">
                New Password
              </label>
              <input
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink outline-none focus:border-teal focus:ring-2 focus:ring-teal/10"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-navy uppercase tracking-wider">
                Confirm New Password
              </label>
              <input
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink outline-none focus:border-teal focus:ring-2 focus:ring-teal/10"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={changingPassword}
            className="bg-navy hover:bg-navy-deep text-white px-5 py-2.5 rounded-xl font-semibold text-xs transition-colors disabled:opacity-60"
          >
            {changingPassword ? "Updating..." : "Update Password"}
          </button>
        </form>
      </section>
    </div>
  );
}
