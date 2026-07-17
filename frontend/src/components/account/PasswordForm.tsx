"use client";

import React, { useState } from "react";
import { Lock, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, ApiError } from "@/lib/api";

export function PasswordForm() {
  const { accessToken } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) return;

    if (newPassword.length < 6) {
      setErrorMsg("New password must be at least 6 characters long.");
      return;
    }

    if (!/[A-Z]/.test(newPassword)) {
      setErrorMsg("New password must contain at least one uppercase letter.");
      return;
    }

    if (!/[0-9]/.test(newPassword)) {
      setErrorMsg("New password must contain at least one number.");
      return;
    }

    if (!/[^A-Za-z0-9]/.test(newPassword)) {
      setErrorMsg("New password must contain at least one special character.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("New password and confirm password do not match.");
      return;
    }

    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      await apiFetch(
        "/auth/me/password",
        {
          method: "PATCH",
          body: JSON.stringify({ currentPassword, newPassword }),
        },
        accessToken,
      );
      setSuccessMsg("Your password has been changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.message
          : "Could not change your password. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClasses =
    "w-full rounded-xl border border-line bg-paper-dim/40 pl-4 pr-10 py-3 text-sm text-ink placeholder:text-ink-soft/50 outline-none focus:border-navy focus:bg-white focus:ring-4 focus:ring-navy/5 transition duration-200";

  return (
    <section className="bg-white border border-line rounded-2xl shadow-diffused p-6 md:p-8 space-y-6">
      <div>
        <h2 className="text-xl font-serif font-semibold text-navy flex items-center gap-2">
          <Lock className="h-5 w-5 text-gold-deep" />
          Change Password
        </h2>
        <p className="text-xs text-ink-soft mt-1.5">
          Update your login credentials. Make sure you use a secure password.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-4 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700 leading-relaxed font-semibold">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="p-4 rounded-xl border border-emerald-100 bg-emerald-50 text-xs text-emerald-700 leading-relaxed font-semibold">
            {successMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Current Password */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-mono font-bold text-navy uppercase tracking-widest">
              Current Password
            </label>
            <div className="relative">
              <input
                type={showCurrent ? "text" : "password"}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className={inputClasses}
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-ink-soft hover:text-ink bg-transparent border-none cursor-pointer"
              >
                {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-mono font-bold text-navy uppercase tracking-widest">
              New Password
            </label>
            <div className="relative">
              <input
                type={showNew ? "text" : "password"}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className={inputClasses}
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-ink-soft hover:text-ink bg-transparent border-none cursor-pointer"
              >
                {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <ul className="text-[11px] text-ink-soft/75 list-disc pl-4 space-y-0.5 mt-1 font-medium">
              <li>At least 6 characters</li>
              <li>At least 1 uppercase letter (A-Z)</li>
              <li>At least 1 number (0-9)</li>
              <li>At least 1 special character (e.g. !@#$)</li>
            </ul>
          </div>

          {/* Confirm Password */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-mono font-bold text-navy uppercase tracking-widest">
              Confirm Password
            </label>
            <div className="relative">
              <input
                type={showConfirm ? "text" : "password"}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className={inputClasses}
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-ink-soft hover:text-ink bg-transparent border-none cursor-pointer"
              >
                {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-line">
          <button
            type="submit"
            disabled={loading}
            className="bg-navy hover:bg-navy-deep text-white px-6 py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest transition duration-200 shadow-sm font-mono disabled:opacity-50"
          >
            {loading ? "Updating..." : "Update Password"}
          </button>
        </div>
      </form>
    </section>
  );
}
