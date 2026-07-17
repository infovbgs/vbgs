"use client";
import { API_BASE_URL } from "@/lib/api";


import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  // If already logged in, redirect to dashboard
  useEffect(() => {
    const token = sessionStorage.getItem("admin_token");
    if (token) {
      router.push("/admin/dashboard");
    }
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    setLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Invalid credentials.");
      }

      if (data.user?.role !== "SUPER_ADMIN" && data.user?.role !== "ADMIN" && data.user?.role !== "EDITOR") {
        throw new Error("Access denied. Admin privileges required.");
      }

      // Save token and user details
      sessionStorage.setItem("admin_token", data.accessToken);
      sessionStorage.setItem("admin_user", JSON.stringify(data.user));

      router.push("/admin/dashboard");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Authentication failed."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper-dim flex items-center justify-center px-6 py-12 relative overflow-hidden bg-[radial-gradient(#dad8cc_1px,transparent_1px)] bg-size-[20px_20px]">
      {/* Decorative gradient blur background blobs */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-gold/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] rounded-full bg-navy/5 blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md bg-white border-t-4 border-t-gold border-x border-b border-line rounded-2xl p-8 md:p-10 shadow-diffused relative z-10">
        {/* Brand identity */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2.5 font-serif font-semibold text-[23px] text-navy tracking-tight hover:opacity-85 transition-opacity">
            <svg className="w-8 h-8 shrink-0" viewBox="0 0 40 40" fill="none">
              <circle cx="20" cy="20" r="19" stroke="#D9A02D" strokeWidth="1.6" />
              <path d="M12 21 L18 27 L28 14" stroke="#16213D" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>VBGS Admin</span>
          </Link>
          <p className="mt-2.5 text-[10px] font-mono uppercase tracking-widest text-ink-soft/60">
            System Authentication Required
          </p>
        </div>

        {errorMsg && (
          <div className="mb-6 p-4 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700 leading-relaxed font-sans">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          {/* Email input */}
          <div className="space-y-2">
            <label className="block text-[10px] font-mono font-semibold text-navy uppercase tracking-widest">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@vbgsfoundation.org"
              className="w-full rounded-xl border border-line bg-paper/30 px-4 py-3 text-sm text-navy placeholder-ink-soft/40 outline-none focus:border-navy focus:bg-white focus:ring-4 focus:ring-navy/5 transition duration-150"
            />
          </div>

          {/* Password input */}
          <div className="space-y-2">
            <label className="block text-[10px] font-mono font-semibold text-navy uppercase tracking-widest">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-line bg-paper/30 pl-4 pr-11 py-3 text-sm text-navy placeholder-ink-soft/40 outline-none focus:border-navy focus:bg-white focus:ring-4 focus:ring-navy/5 transition duration-150"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-soft/50 hover:text-navy transition-colors focus:outline-none cursor-pointer bg-transparent border-none p-0 flex items-center justify-center"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-navy hover:bg-navy-deep text-white py-3.5 rounded-xl font-semibold text-xs transition-all duration-200 hover:-translate-y-0.5 active:scale-95 disabled:opacity-60 flex items-center justify-center gap-2 shadow-sm"
          >
            {loading ? "Authenticating..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
