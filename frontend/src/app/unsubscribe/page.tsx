"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { API_BASE_URL } from "@/lib/api";

function UnsubscribeForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [initialCheckLoading, setInitialCheckLoading] = useState(false);
  const [alreadyUnsubscribed, setAlreadyUnsubscribed] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    const emailParam = searchParams.get("email");
    if (!emailParam) return;

    setEmail(emailParam);

    const checkSubscriberStatus = async () => {
      setInitialCheckLoading(true);
      setErrorMsg("");
      setValidationError("");

      try {
        const res = await fetch(`${API_BASE_URL}/newsletter/status?email=${encodeURIComponent(emailParam.trim())}`);
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.message || "Failed to verify email address status.");
        }

        if (data.active === false) {
          setAlreadyUnsubscribed(true);
          setSuccess(true);
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Failed to verify email address status.");
      } finally {
        setInitialCheckLoading(false);
      }
    };

    void checkSubscriberStatus();
  }, [searchParams]);

  const validateEmail = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) {
      return "Email address is required";
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      return "Please enter a valid email address";
    }
    return "";
  };

  const handleUnsubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateEmail(email);
    if (err) {
      setValidationError(err);
      return;
    }

    setValidationError("");
    setLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch(`${API_BASE_URL}/newsletter/unsubscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "We could not find this email in our subscribers list.");
      }

      setSuccess(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unsubscription failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (initialCheckLoading) {
    return (
      <div className="text-center py-12 flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-6 w-6 text-navy animate-spin" />
        <p className="font-mono text-xs text-ink-soft uppercase tracking-widest animate-pulse">
          Checking status...
        </p>
      </div>
    );
  }

  if (success) {
    return (
      <div className="text-center py-6 space-y-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal/10">
          <CheckCircle2 className="h-8 w-8 text-teal" />
        </div>
        <div>
          <h1 className="text-2xl font-serif font-semibold text-navy">
            {alreadyUnsubscribed ? "Already Unsubscribed" : "Unsubscribed Successfully"}
          </h1>
          <p className="mt-3 text-sm text-ink-soft leading-relaxed max-w-sm mx-auto">
            {alreadyUnsubscribed 
              ? "You have already unsubscribed from our newsletter. No further actions are needed."
              : "You have been removed from our mailing list. You will no longer receive monthly updates and impact dispatches from VBGS."
            }
          </p>
        </div>
        <div className="pt-4">
          <Link
            href="/"
            className="inline-block bg-navy hover:bg-navy-deep text-white px-6 py-3 rounded-xl font-semibold text-xs transition-all hover:-translate-y-0.5 active:scale-95 shadow-diffused"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold/10 mb-4">
          <Mail className="h-6 w-6 text-gold-deep" />
        </div>
        <h1 className="text-2xl font-serif font-semibold text-navy">Unsubscribe from Newsletter</h1>
        <p className="mt-2 text-sm text-ink-soft max-w-sm mx-auto">
          We&apos;re sorry to see you go. Confirm your email address below to stop receiving updates.
        </p>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700 leading-relaxed font-semibold flex gap-2 items-start">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleUnsubscribe} className="space-y-5" noValidate>
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-navy uppercase tracking-wider">
            Email Address
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (validationError) setValidationError("");
            }}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink placeholder-ink-soft/40 outline-none focus:border-teal focus:ring-2 focus:ring-teal/10 transition"
          />
          {validationError && (
            <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
              {validationError}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-navy hover:bg-navy-deep text-white py-3 rounded-xl font-semibold text-xs transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-60 flex items-center justify-center gap-2 shadow-diffused"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Processing...
            </>
          ) : (
            "Confirm Unsubscribe"
          )}
        </button>
      </form>
    </div>
  );
}

export default function UnsubscribePage() {
  return (
    <div className="bg-paper min-h-screen flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-md bg-white border-t-4 border-t-gold border-x border-b border-line rounded-2xl p-8 md:p-10 shadow-diffused">
        <Suspense
          fallback={
            <div className="text-center py-12 flex flex-col items-center justify-center gap-3">
              <Loader2 className="h-6 w-6 text-navy animate-spin" />
              <p className="font-mono text-xs text-ink-soft uppercase tracking-widest animate-pulse">
                Initializing unsubscribe portal...
              </p>
            </div>
          }
        >
          <UnsubscribeForm />
        </Suspense>
      </div>
    </div>
  );
}
