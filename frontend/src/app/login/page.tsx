"use client";

import React, { useState, Suspense, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Script from "next/script";
import { useAuth } from "@/context/AuthContext";
import { ApiError, apiFetch } from "@/lib/api";
import { motion, AnimatePresence } from "framer-motion";
import { X, Mail, Lock, KeyRound, CheckCircle2, Eye, EyeOff } from "lucide-react";

const loginSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";

type LoginFormValues = z.infer<typeof loginSchema>;

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, loginWithOtp, loginWithGoogle } = useAuth();
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const googleButtonRef = useRef<HTMLDivElement>(null);

  // OTP Login States
  const [loginMethod, setLoginMethod] = useState<"password" | "otp">("password");
  const [otpStep, setOtpStep] = useState<"request" | "verify">("request");
  const [otpEmail, setOtpEmail] = useState("");
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [otpLoading, setOtpLoading] = useState(false);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleOtpDigitChange = (value: string, index: number) => {
    if (/^[0-9]?$/.test(value)) {
      const nextDigits = [...otpDigits];
      nextDigits[index] = value;
      setOtpDigits(nextDigits);

      if (value !== "" && index < 5) {
        otpInputRefs.current[index + 1]?.focus();
      }
    }
  };

  const handleOtpDigitKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace" && otpDigits[index] === "" && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleRequestOtpCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpLoading) return;
    if (!otpEmail.trim()) return;
    setOtpLoading(true);
    setErrorMsg("");

    try {
      await apiFetch("/auth/otp/request", {
        method: "POST",
        body: JSON.stringify({ email: otpEmail.trim().toLowerCase() }),
      });
      setOtpStep("verify");
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 50);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : "Failed to send code. Check email and try again."
      );
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtpAndLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpLoading) return;
    const code = otpDigits.join("");
    if (code.length < 6) {
      setErrorMsg("Please enter all 6 digits.");
      return;
    }
    setOtpLoading(true);
    setErrorMsg("");

    try {
      await loginWithOtp(otpEmail.trim().toLowerCase(), code);
      sessionStorage.setItem("toast_msg", "Successfully logged in via OTP.");
      sessionStorage.setItem("toast_type", "success");
      router.push(searchParams.get("redirect") || "/");
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : "Invalid code. Please try again."
      );
    } finally {
      setOtpLoading(false);
    }
  };

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: "onChange",
  });

  const redirectTo = searchParams.get("redirect") || "/";

  const handleGoogleSuccess = useCallback(
    async (response: { credential: string }) => {
      setGoogleLoading(true);
      setErrorMsg("");
      try {
        await loginWithGoogle(response.credential);
        sessionStorage.setItem("toast_msg", "Signed in with Google.");
        sessionStorage.setItem("toast_type", "success");
        router.push(redirectTo);
      } catch (err) {
        setErrorMsg(
          err instanceof ApiError ? err.message : "Google sign-in failed. Please try again.",
        );
      } finally {
        setGoogleLoading(false);
      }
    },
    [loginWithGoogle, router, redirectTo],
  );

  // Render Google's official button once the GSI script is ready
  const initGoogleButton = useCallback(() => {
    if (!googleButtonRef.current || !GOOGLE_CLIENT_ID) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const google = (window as any).google;
    if (!google?.accounts?.id) return;
    google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: handleGoogleSuccess,
    });
    google.accounts.id.renderButton(googleButtonRef.current, {
      type: "standard",
      theme: "outline",
      size: "large",
      text: "signin_with",
      shape: "rectangular",
      width: googleButtonRef.current.offsetWidth || 400,
    });
  }, [handleGoogleSuccess]);

  useEffect(() => {
    // Re-render button when ref mounts (GSI may already be loaded)
    initGoogleButton();
  }, [initGoogleButton]);

  const onSubmit = async (values: LoginFormValues) => {
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg("");
    try {
      await login(values.email, values.password);
      sessionStorage.setItem("toast_msg", "Successfully logged in.");
      sessionStorage.setItem("toast_type", "success");
      router.push(searchParams.get("redirect") || "/");
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : "Unable to sign in. Please try again.",
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-paper min-h-screen flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-md bg-white border-t-4 border-t-gold border-x border-b border-line rounded-2xl p-8 md:p-10 shadow-diffused">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-serif font-semibold text-navy">Welcome Back</h1>
          <p className="mt-2 text-sm text-ink-soft">
            Sign in to track your donations and share your story.
          </p>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-line mb-6">
          <button
            type="button"
            onClick={() => { setLoginMethod("password"); setErrorMsg(""); }}
            className={`flex-1 pb-3 text-xs font-bold uppercase tracking-widest border-b-2 transition-all cursor-pointer ${
              loginMethod === "password"
                ? "border-navy text-navy font-bold"
                : "border-transparent text-ink-soft hover:text-ink"
            }`}
          >
            Password
          </button>
          <button
            type="button"
            onClick={() => { setLoginMethod("otp"); setErrorMsg(""); }}
            className={`flex-1 pb-3 text-xs font-bold uppercase tracking-widest border-b-2 transition-all cursor-pointer ${
              loginMethod === "otp"
                ? "border-navy text-navy font-bold"
                : "border-transparent text-ink-soft hover:text-ink"
            }`}
          >
            OTP Login
          </button>
        </div>

        {/* Google Sign-In */}
        {GOOGLE_CLIENT_ID && (
          <>
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-line" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-white px-3 text-[11px] font-semibold uppercase tracking-widest text-ink-soft">
                  or continue with
                </span>
              </div>
            </div>
            <div
              ref={googleButtonRef}
              className={`w-full flex justify-center transition-opacity ${googleLoading ? "opacity-50 pointer-events-none" : ""}`}
            />
            {googleLoading && (
              <p className="text-center text-xs text-ink-soft mt-1">Signing in...</p>
            )}
          </>
        )}

        {errorMsg && (
          <div className="mb-6 p-4 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700 leading-relaxed font-semibold">
            {errorMsg}
          </div>
        )}

        {loginMethod === "password" ? (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-navy uppercase tracking-wider">
                Email Address
              </label>
              <input
                key="password-login-email"
                type="email"
                autoComplete="email"
                {...register("email")}
                className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink placeholder-ink-soft/60 outline-none focus:border-teal focus:ring-2 focus:ring-teal/10"
                placeholder="you@example.com"
              />
              {errors.email && (
                <p className="text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-navy uppercase tracking-wider">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgotPassword(true)}
                  className="text-xs font-semibold text-teal hover:underline outline-none border-none bg-transparent cursor-pointer p-0"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  {...register("password")}
                  className="w-full rounded-xl border border-line bg-white pl-4 pr-11 py-2.5 text-sm text-ink placeholder-ink-soft/60 outline-none focus:border-teal focus:ring-2 focus:ring-teal/10"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-soft/65 hover:text-navy transition-colors focus:outline-none cursor-pointer bg-transparent border-none p-0 flex items-center justify-center"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-600">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-navy hover:bg-navy-deep text-white py-3 rounded-xl font-semibold text-sm transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-60 shadow-diffused cursor-pointer"
            >
              {submitting ? "Signing in..." : "Sign In"}
            </button>
          </form>
        ) : (
          otpStep === "request" ? (
            <form onSubmit={handleRequestOtpCode} className="space-y-5">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-navy uppercase tracking-wider">
                  Email Address
                </label>
                <input
                  key="otp-login-email"
                  type="email"
                  required
                  value={otpEmail}
                  onChange={(e) => setOtpEmail(e.target.value)}
                  className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink placeholder-ink-soft/60 outline-none focus:border-teal focus:ring-2 focus:ring-teal/10"
                  placeholder="you@example.com"
                />
              </div>

              <button
                type="submit"
                disabled={otpLoading}
                className="w-full bg-navy hover:bg-navy-deep text-white py-3 rounded-xl font-semibold text-sm transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-60 shadow-diffused cursor-pointer"
              >
                {otpLoading ? "Sending Code..." : "Send Verification Code"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtpAndLogin} className="space-y-5">
              <div className="text-center mb-2">
                <p className="text-xs text-ink-soft leading-relaxed">
                  We sent a 6-digit verification code to <strong className="text-navy">{otpEmail}</strong>. Enter it below.
                </p>
              </div>

              <div className="flex justify-center gap-2 py-2">
                {otpDigits.map((digit, i) => (
                  <input
                    key={i}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    ref={(el) => { otpInputRefs.current[i] = el; }}
                    onChange={(e) => handleOtpDigitChange(e.target.value, i)}
                    onKeyDown={(e) => handleOtpDigitKeyDown(e, i)}
                    className="w-10 h-12 text-center text-lg font-mono font-bold rounded-xl border border-line bg-white focus:outline-none focus:border-teal focus:ring-2 focus:ring-teal/10"
                  />
                ))}
              </div>

              <div className="space-y-2">
                <button
                  type="submit"
                  disabled={otpLoading}
                  className="w-full bg-navy hover:bg-navy-deep text-white py-3 rounded-xl font-semibold text-sm transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-60 shadow-diffused cursor-pointer"
                >
                  {otpLoading ? "Verifying..." : "Verify & Sign In"}
                </button>
                <div className="flex justify-between items-center px-1">
                  <button
                    type="button"
                    onClick={handleRequestOtpCode}
                    disabled={otpLoading}
                    className="text-xs font-semibold text-teal hover:underline outline-none border-none bg-transparent cursor-pointer p-0"
                  >
                    Resend Code
                  </button>
                  <button
                    type="button"
                    onClick={() => { setOtpStep("request"); setOtpDigits(["", "", "", "", "", ""]); }}
                    disabled={otpLoading}
                    className="text-xs font-semibold text-teal hover:underline outline-none border-none bg-transparent cursor-pointer p-0"
                  >
                    Change Email
                  </button>
                </div>
              </div>
            </form>
          )
        )}

        <p className="mt-6 text-center text-sm text-ink-soft">
          Don&apos;t have an account?{" "}
          <Link
            href={
              searchParams.get("redirect")
                ? `/signup?redirect=${encodeURIComponent(searchParams.get("redirect")!)}`
                : "/signup"
            }
            className="font-semibold text-teal hover:underline"
          >
            Sign up
          </Link>
        </p>
      </div>

      <AnimatePresence>
        {showForgotPassword && (
          <ForgotPasswordModal onClose={() => setShowForgotPassword(false)} />
        )}
      </AnimatePresence>

      {/* Google Identity Services — loaded only on this page */}
      {GOOGLE_CLIENT_ID && (
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
          onLoad={initGoogleButton}
        />
      )}
    </div>
  );
}

interface ForgotPasswordModalProps {
  onClose: () => void;
}

function ForgotPasswordModal({ onClose }: ForgotPasswordModalProps) {
  const [step, setStep] = useState<"email" | "code" | "reset" | "success">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setErrorMsg("");

    try {
      await apiFetch("/auth/forgot-password/request", {
        method: "POST",
        body: JSON.stringify({ email: email.trim() }),
      });
      setStep("code");
      setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 50);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "Request failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join("");
    if (code.length < 4) {
      setErrorMsg("Please enter all 4 digits");
      return;
    }
    setLoading(true);
    setErrorMsg("");

    try {
      await apiFetch("/auth/forgot-password/verify", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), code }),
      });
      setStep("reset");
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "Verification failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setErrorMsg("Password must be at least 8 characters long");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match");
      return;
    }
    setLoading(true);
    setErrorMsg("");

    try {
      await apiFetch("/auth/forgot-password/reset", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
          code: otp.join(""),
          password: newPassword,
        }),
      });
      setStep("success");
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "Reset failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (value: string, index: number) => {
    if (/^[0-9]?$/.test(value)) {
      const newOtp = [...otp];
      newOtp[index] = value;
      setOtp(newOtp);

      if (value !== "" && index < 3) {
        inputRefs.current[index + 1]?.focus();
      }
    }
  };

  const handleOtpKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace" && otp[index] === "" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 backdrop-blur-sm px-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-transparent"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 15 }}
            transition={{ type: "spring", duration: 0.4 }}
            className="w-full max-w-md bg-white border border-line rounded-2xl p-6 sm:p-8 shadow-diffused relative z-10"
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-ink-soft hover:text-ink cursor-pointer bg-transparent border-none"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>

            {step === "email" && (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <div className="text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold/10 mb-3">
                    <KeyRound className="h-6 w-6 text-gold-deep" />
                  </div>
                  <h3 className="text-lg font-serif font-semibold text-navy">Forgot Password?</h3>
                  <p className="text-xs text-ink-soft mt-1 leading-relaxed">
                    Enter your email address and we&apos;ll send you a 4-digit code to verify your identity.
                  </p>
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700 leading-relaxed font-medium">
                    {errorMsg}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-navy uppercase tracking-wider">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink placeholder-ink-soft/60 outline-none focus:border-teal focus:ring-2 focus:ring-teal/10"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-navy hover:bg-navy-deep text-white py-3 rounded-xl font-semibold text-sm transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-60 shadow-diffused cursor-pointer"
                >
                  {loading ? "Sending Code..." : "Send Verification Code"}
                </button>
              </form>
            )}

            {step === "code" && (
              <form onSubmit={handleVerifyOtp} className="space-y-5">
                <div className="text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal/10 mb-3">
                    <Mail className="h-6 w-6 text-teal" />
                  </div>
                  <h3 className="text-lg font-serif font-semibold text-navy">Enter Verification Code</h3>
                  <p className="text-xs text-ink-soft mt-1 leading-relaxed">
                    We sent a 4-digit verification code to <strong className="text-navy">{email}</strong>. Enter it below.
                  </p>
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700 leading-relaxed font-medium">
                    {errorMsg}
                  </div>
                )}

                <div className="flex justify-center gap-3 py-2">
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      ref={(el) => { inputRefs.current[i] = el; }}
                      onChange={(e) => handleOtpChange(e.target.value, i)}
                      onKeyDown={(e) => handleOtpKeyDown(e, i)}
                      className="w-12 h-14 text-center text-xl font-mono font-bold rounded-xl border border-line bg-white focus:outline-none focus:border-teal focus:ring-2 focus:ring-teal/10"
                    />
                  ))}
                </div>

                <div className="space-y-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-navy hover:bg-navy-deep text-white py-3 rounded-xl font-semibold text-sm transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-60 shadow-diffused cursor-pointer"
                  >
                    {loading ? "Verifying..." : "Verify Code"}
                  </button>
                  <button
                    type="button"
                    onClick={handleRequestOtp}
                    disabled={loading}
                    className="w-full bg-transparent hover:bg-paper-dim text-ink-soft py-2.5 rounded-xl font-medium text-xs transition-colors cursor-pointer"
                  >
                    Resend Code
                  </button>
                </div>
              </form>
            )}

            {step === "reset" && (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div className="text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal/10 mb-3">
                    <Lock className="h-6 w-6 text-teal" />
                  </div>
                  <h3 className="text-lg font-serif font-semibold text-navy">Set New Password</h3>
                  <p className="text-xs text-ink-soft mt-1 leading-relaxed">
                    Your identity has been verified. Choose a strong, new password below.
                  </p>
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700 leading-relaxed font-medium">
                    {errorMsg}
                  </div>
                )}

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-navy uppercase tracking-wider">
                      New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? "text" : "password"}
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-line bg-white pl-4 pr-11 py-2.5 text-sm text-ink placeholder-ink-soft/60 outline-none focus:border-teal focus:ring-2 focus:ring-teal/10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-soft/65 hover:text-navy transition-colors focus:outline-none cursor-pointer bg-transparent border-none p-0 flex items-center justify-center"
                      >
                        {showNewPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-navy uppercase tracking-wider">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-line bg-white pl-4 pr-11 py-2.5 text-sm text-ink placeholder-ink-soft/60 outline-none focus:border-teal focus:ring-2 focus:ring-teal/10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-soft/65 hover:text-navy transition-colors focus:outline-none cursor-pointer bg-transparent border-none p-0 flex items-center justify-center"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-navy hover:bg-navy-deep text-white py-3 rounded-xl font-semibold text-sm transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-60 shadow-diffused cursor-pointer"
                >
                  {loading ? "Resetting..." : "Reset Password"}
                </button>
              </form>
            )}

            {step === "success" && (
              <div className="text-center py-6 space-y-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal/10">
                  <CheckCircle2 className="h-8 w-8 text-teal" />
                </div>
                <div>
                  <h3 className="text-xl font-serif font-semibold text-navy">Password Reset Successfully</h3>
                  <p className="text-xs text-ink-soft mt-1.5 leading-relaxed">
                    Your password has been changed. You will be redirected to the login panel.
                  </p>
                </div>
              </div>
            )}
          </motion.div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
