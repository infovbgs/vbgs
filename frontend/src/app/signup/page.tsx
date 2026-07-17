"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import { Eye, EyeOff } from "lucide-react";

const signupSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name"),
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .regex(/^\d{10}$/, "Phone number must be exactly 10 digits"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),
});

type SignupFormValues = z.infer<typeof signupSchema>;

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register: registerUser } = useAuth();
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    mode: "onChange",
  });

  const onSubmit = async (values: SignupFormValues) => {
    setSubmitting(true);
    setErrorMsg("");
    try {
      await registerUser({
        name: values.name,
        email: values.email,
        password: values.password,
        phone: values.phone,
      });
      sessionStorage.setItem("toast_msg", "Account created successfully.");
      sessionStorage.setItem("toast_type", "success");
      router.push(searchParams.get("redirect") || "/");
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : "Unable to create your account. Please try again.",
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-paper min-h-screen flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-md bg-white border-t-4 border-t-gold border-x border-b border-line rounded-2xl p-8 md:p-10 shadow-diffused">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-serif font-semibold text-navy">Create Your Account</h1>
          <p className="mt-2 text-sm text-ink-soft">
            Join VBGS to track your donations and share your experience.
          </p>
        </div>

        {errorMsg && (
          <div className="mb-6 p-4 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700 leading-relaxed font-semibold">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-navy uppercase tracking-wider">
              Full Name
            </label>
            <input
              type="text"
              autoComplete="name"
              {...register("name")}
              className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink placeholder-ink-soft/60 outline-none focus:border-teal focus:ring-2 focus:ring-teal/10"
              placeholder="Your full name"
            />
            {errors.name && <p className="text-xs text-red-600">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-navy uppercase tracking-wider">
              Email Address
            </label>
            <input
              type="email"
              autoComplete="email"
              {...register("email")}
              className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink placeholder-ink-soft/60 outline-none focus:border-teal focus:ring-2 focus:ring-teal/10"
              placeholder="you@example.com"
            />
            {errors.email && <p className="text-xs text-red-600">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-navy uppercase tracking-wider">
              Phone Number
            </label>
            <input
              type="text"
              autoComplete="tel"
              required
              maxLength={10}
              onInput={(e) => {
                e.currentTarget.value = e.currentTarget.value.replace(/[^0-9]/g, "");
              }}
              {...register("phone")}
              className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink placeholder-ink-soft/60 outline-none focus:border-teal focus:ring-2 focus:ring-teal/10"
              placeholder="9876543210"
            />
            {errors.phone && <p className="text-xs text-red-600">{errors.phone.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-navy uppercase tracking-wider">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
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
            <ul className="text-[11px] text-ink-soft/75 list-disc pl-4 space-y-0.5 mt-1 font-medium">
              <li>At least 8 characters</li>
              <li>At least 1 uppercase letter (A-Z)</li>
              <li>At least 1 number (0-9)</li>
              <li>At least 1 special character (e.g. !@#$)</li>
            </ul>
            {errors.password && (
              <p className="text-xs text-red-600">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-navy hover:bg-navy-deep text-white py-3 rounded-xl font-semibold text-sm transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-60 shadow-diffused"
          >
            {submitting ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-soft">
          Already have an account?{" "}
          <Link
            href={
              searchParams.get("redirect")
                ? `/login?redirect=${encodeURIComponent(searchParams.get("redirect")!)}`
                : "/login"
            }
            className="font-semibold text-teal hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={null}>
      <SignupForm />
    </Suspense>
  );
}
