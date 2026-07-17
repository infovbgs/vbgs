"use client";
import { API_BASE_URL } from "@/lib/api";


import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ShieldCheck, Heart, Receipt, AlertCircle, LogIn, UserPlus, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { formatCurrency } from "@/lib/api";

interface ProjectOption {
  id: string;
  title: string;
}

interface RazorpayCheckoutInstance {
  open: () => void;
}

interface RazorpayPaymentResponse {
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  razorpay_signature?: string;
}

interface RazorpayCheckoutOptions {
  key: string;
  amount?: number;
  currency?: string;
  order_id?: string;
  subscription_id?: string;
  name: string;
  description: string;
  prefill: { name: string; email: string; contact: string };
  theme: { color: string };
  handler: (response: RazorpayPaymentResponse) => void;
  modal: { ondismiss: () => void };
  // Surfaces UPI / Google Pay as the first payment block in Checkout,
  // instead of leaving donors to find it under a generic "more options" list.
  config?: {
    display: {
      blocks: Record<
        string,
        { name: string; instruments: { method: string }[] }
      >;
      sequence: string[];
      preferences: { show_default_blocks: boolean };
    };
  };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayCheckoutInstance;
  }
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function DonateForm() {
  const searchParams = useSearchParams();
  const preselectedProject = searchParams.get("project") || "general";
  const { user, accessToken, isAuthenticated } = useAuth();

  const [amount, setAmount] = useState("1000");
  const [customAmount, setCustomAmount] = useState("");
  const [isMonthly, setIsMonthly] = useState(false);
  const [projectName, setProjectName] = useState(preselectedProject);
  const [donorName, setDonorName] = useState("");
  const [donorEmail, setDonorEmail] = useState("");
  const [donorPhone, setDonorPhone] = useState("");
  const [showAuthGate, setShowAuthGate] = useState(false);

  // Prefill from the logged-in donor's profile without clobbering manual edits
  useEffect(() => {
    if (!isAuthenticated || !user) return;
    // Auth hydrates asynchronously from localStorage after this component's
    // first render, so the profile fields can't be seeded during render -
    // this effect fires once auth resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDonorName((prev) => prev || user.name || "");
    setDonorEmail((prev) => prev || user.email || "");
    setDonorPhone((prev) => prev || user.phone || "");
  }, [isAuthenticated, user]);

  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [receiptUrl, setReceiptUrl] = useState("");
  const [receiptNumber, setReceiptNumber] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [amountError, setAmountError] = useState("");

  const MIN_DONATION = 100;
  const presets = ["500", "1000", "2500", "5000"];

  useEffect(() => {
    let active = true;
    const fetchProjects = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/projects/search`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ category: "all" }),
        });
        if (res.ok) {
          const data = await res.json();
          if (active && Array.isArray(data)) {
            setProjects(
              data.map((p: { id: string; title: string }) => ({
                id: p.id,
                title: p.title,
              })),
            );
          }
        }
      } catch {
        // Network/API error — allocation dropdown falls back to General Pool only
      } finally {
        if (active) setProjectsLoading(false);
      }
    };
    fetchProjects();
    return () => {
      active = false;
    };
  }, []);

  const selectedProject = projects.find((p) => p.id === projectName);

  const getFinalAmount = () => {
    return customAmount ? parseFloat(customAmount) : parseFloat(amount);
  };


  // Creates a real Razorpay Order server-side, opens Razorpay Checkout
  // against it, then sends the payment result to /donate/verify — the
  // backend cryptographically verifies the signature before recording
  // anything, so a donation can't be faked by just calling our API.
  const authHeaders: Record<string, string> = accessToken
    ? { Authorization: `Bearer ${accessToken}` }
    : {};

  const handleOneTimeDonate = async (donationAmount: number) => {
    const orderRes = await fetch(`${API_BASE_URL}/donate/order`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({
        amount: donationAmount,
        projectId: projectName === "general" ? null : projectName,
      }),
    });

    if (!orderRes.ok) {
      throw new Error("Donation failed");
    }
    const order = await orderRes.json();

    const scriptLoaded = await loadRazorpayCheckoutScript();
    if (!scriptLoaded || !window.Razorpay) {
      throw new Error("Could not load secure payment window");
    }

    await new Promise<void>((resolve, reject) => {
      const checkout = new window.Razorpay!({
        key: order.keyId,
        amount: Math.round(order.amount * 100),
        currency: order.currency,
        order_id: order.orderId,
        name: "VBGS Charitable Trust",
        description: "One-time Donation",
        prefill: { name: donorName, email: donorEmail, contact: donorPhone },
        theme: { color: "#16213D" },
        config: {
          display: {
            blocks: {
              upi: {
                name: "UPI / Google Pay",
                instruments: [
                  {
                    method: "upi",
                  },
                ],
              },
            },
            sequence: ["block.upi"],
            preferences: {
              show_default_blocks: true,
            },
          },
        },
        handler: (response) => {
          fetch(`${API_BASE_URL}/donate/verify`, {
            method: "POST",
            headers: { "Content-Type": "application/json", ...authHeaders },
            body: JSON.stringify({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              amount: donationAmount,
              donorName,
              donorEmail,
              donorPhone,
              projectId: projectName === "general" ? null : projectName,
            }),
          })
            .then((verifyRes) => {
              if (!verifyRes.ok) throw new Error();
              return verifyRes.json();
            })
            .then((data) => {
              setReceiptNumber(data.receiptNumber);
              setReceiptUrl(data.pdfUrl);
              setSuccess(true);
              resolve();
            })
            .catch(() => reject(new Error("Payment verification failed")));
        },
        modal: {
          ondismiss: () => reject(new Error("Payment window closed")),
        },
      });
      checkout.open();
    });
  };

  // Creates the Razorpay Subscription server-side, then opens Razorpay's
  // hosted Checkout so the donor authorizes the recurring mandate
  // (UPI Autopay / card e-mandate). The actual first (and every later)
  // charge happens asynchronously via Razorpay's webhook once authorized —
  // there's no receipt to show yet at this point, only confirmation the
  // pledge was set up.
  const handleMonthlySubscribe = async (donationAmount: number) => {
    const res = await fetch(`${API_BASE_URL}/donate/subscribe`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({
        amount: donationAmount,
        donorName,
        donorEmail,
        donorPhone,
        projectId: projectName === "general" ? null : projectName,
      }),
    });

    if (!res.ok) {
      throw new Error("Could not set up monthly donation");
    }

    const data = await res.json();

    const scriptLoaded = await loadRazorpayCheckoutScript();
    if (!scriptLoaded || !window.Razorpay) {
      throw new Error("Could not load secure payment window");
    }

    await new Promise<void>((resolve, reject) => {
      const checkout = new window.Razorpay!({
        key: data.keyId,
        subscription_id: data.subscriptionId,
        name: "VBGS Charitable Trust",
        description: "Monthly Donation",
        prefill: { name: donorName, email: donorEmail, contact: donorPhone },
        theme: { color: "#16213D" },
        config: {
          display: {
            blocks: {
              upi: {
                name: "UPI / Google Pay",
                instruments: [
                  {
                    method: "upi",
                  },
                ],
              },
            },
            sequence: ["block.upi"],
            preferences: {
              show_default_blocks: true,
            },
          },
        },
        handler: () => {
          setSubscribed(true);
          setSuccess(true);
          resolve();
        },
        modal: {
          ondismiss: () => reject(new Error("Payment window closed")),
        },
      });
      checkout.open();
    });
  };

  const handleDonate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthenticated) {
      setShowAuthGate(true);
      return;
    }

    const donationAmount = getFinalAmount();
    if (isNaN(donationAmount) || donationAmount < MIN_DONATION) {
      setAmountError(`Please enter a donation amount of at least ₹${MIN_DONATION}.`);
      return;
    }

    setAmountError("");
    setLoading(true);
    setErrorMsg("");

    try {
      if (isMonthly) {
        await handleMonthlySubscribe(donationAmount);
      } else {
        await handleOneTimeDonate(donationAmount);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setErrorMsg(
        message === "Payment window closed"
          ? "Payment window closed before completing authorization."
          : message === "Payment verification failed"
            ? "We couldn't verify your payment. If money was deducted, please contact us with your payment reference."
            : isMonthly
              ? "Could not set up monthly donation. Please try again."
              : "Donation failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="bg-paper min-h-screen py-16">
        <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Left Column: Form Info & Tax Exemptions */}
            <div className="lg:col-span-7 space-y-8">
              <div>
                <p className="font-mono text-xs font-semibold tracking-wider text-gold-deep uppercase">
                  Make a difference
                </p>
                <h1 className="text-4xl font-serif font-semibold text-navy mt-3 leading-tight">
                  Support Our Ground Operations
                </h1>
                <p className="mt-4 text-base text-ink-soft max-w-xl leading-relaxed">
                  VBGS Charitable Trust is a registered public charitable trust. 100% of
                  your online donation is spent on field project supplies, generic
                  medicines, and meals.
                </p>
                {selectedProject && (
                  <p className="mt-4 text-sm text-navy font-semibold bg-white border border-line rounded-xl px-4 py-3 max-w-xl">
                    You are donating directly to:{" "}
                    <span className="text-teal">{selectedProject.title}</span>
                  </p>
                )}
              </div>

              {/* Credibility badges */}
              <div className="border border-line rounded-2xl p-6 bg-white space-y-4 shadow-diffused max-w-xl">
                <div className="flex gap-3">
                  <ShieldCheck className="h-5 w-5 text-teal shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-navy text-sm">
                      80G Tax Deductions
                    </h4>
                    <p className="text-xs text-ink-soft mt-0.5">
                      All donations are eligible for a 50% tax exemption under
                      Section 80G of the Income Tax Act.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Receipt className="h-5 w-5 text-teal shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-navy text-sm">
                      Instant Electronic Receipts
                    </h4>
                    <p className="text-xs text-ink-soft mt-0.5">
                      As soon as the payment completes, a downloadable tax receipt
                      will be sent to your email.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4 max-w-xl">
                <span className="block text-[11px] font-bold text-navy uppercase tracking-wider">
                  Note:
                </span>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs text-ink-soft font-medium">
                    <AlertCircle className="h-4 w-4 text-gold shrink-0" />
                    <span>
                      INR payments supported via UPI, Debit/Credit Card, and Net
                      Banking.
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-ink-soft font-medium">
                    <AlertCircle className="h-4 w-4 text-teal shrink-0" />
                    <span>
                      To cancel your monthly autopay donation, please contact the admin.
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Donation Card */}
            <div className="lg:col-span-5">
              <div className="bg-white border border-line rounded-2xl p-8 shadow-diffused">
                {success ? (
                  <div className="space-y-6 text-center py-6">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal/10">
                      <Heart className="h-6 w-6 text-teal fill-current" />
                    </div>
                    <h3 className="text-2xl font-serif font-semibold text-navy">
                      {subscribed
                        ? "Your Monthly Pledge Is Set Up!"
                        : "Thank You for Your Support!"}
                    </h3>
                    <p className="text-sm text-ink-soft leading-relaxed">
                      {subscribed ? (
                        <>
                          Your recurring mandate for{" "}
                          <strong className="text-navy">
                            {formatCurrency(getFinalAmount())}
                          </strong>{" "}
                          per month has been authorized.
                        </>
                      ) : (
                        <>
                          Your contribution of{" "}
                          <strong className="text-navy">
                            {formatCurrency(getFinalAmount())}
                          </strong>{" "}
                          was successfully received.
                        </>
                      )}
                    </p>

                    <div className="border border-line rounded-xl p-4 bg-paper/50 text-left space-y-2">
                      {subscribed ? (
                        <div className="space-y-1.5">
                          <p className="text-xs text-ink-soft">
                            You&apos;ll be charged automatically each month. A receipt
                            will be emailed to <strong>{donorEmail}</strong> after
                            every charge, starting with the first one shortly.
                          </p>
                          <p className="text-[11px] text-ink-soft/80 border-t border-line/40 pt-1.5">
                            Note: To cancel your auto-pay donation at any time, please contact the admin.
                          </p>
                        </div>
                      ) : (
                        <>
                          <p className="text-xs text-ink-soft font-mono">
                            Receipt Number: <strong>{receiptNumber}</strong>
                          </p>
                          <p className="text-xs text-ink-soft">
                            A receipt copy has also been dispatched to{" "}
                            <strong>{donorEmail}</strong>.
                          </p>
                        </>
                      )}
                      <div className="border-t border-line/40 pt-2.5 mt-2">
                        <p className="text-xs text-ink-soft">
                          You can view this receipt and track your full giving history anytime in the{" "}
                          <Link href="/account" className="text-teal font-semibold hover:underline">
                            Donor Portal
                          </Link>.
                        </p>
                      </div>
                    </div>

                    <div className="pt-4 flex flex-col gap-2">
                      {!subscribed && (
                        <a
                          href={receiptUrl}
                          download
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-navy hover:bg-navy-deep text-white px-5 py-3 rounded-xl font-semibold text-xs transition-colors block text-center shadow-diffused"
                        >
                          Download Receipt PDF
                        </a>
                      )}
                      <Link
                        href="/account"
                        className="bg-teal hover:bg-teal-600 text-white px-5 py-3 rounded-xl font-semibold text-xs transition-colors block text-center shadow-diffused"
                      >
                        Go to Donor Portal
                      </Link>
                      <button
                        onClick={() => {
                          setSuccess(false);
                          setSubscribed(false);
                          setCustomAmount("");
                          setDonorName("");
                          setDonorEmail("");
                          setDonorPhone("");
                        }}
                        className="border border-line text-navy hover:border-ink px-5 py-3 rounded-xl font-semibold text-xs transition-colors block w-full"
                      >
                        Donate Again
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleDonate} className="space-y-6">
                    {errorMsg && (
                      <div className="p-3 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700 font-medium leading-relaxed">
                        {errorMsg}
                      </div>
                    )}
                    {/* Frequence Toggle */}
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2 bg-paper p-1 rounded-xl border border-line">
                        <button
                          type="button"
                          onClick={() => setIsMonthly(false)}
                          className={`py-2 text-xs font-semibold rounded-lg transition-colors ${!isMonthly
                              ? "bg-white shadow-sm text-navy"
                              : "text-ink-soft hover:text-ink"
                            }`}
                        >
                          One Time
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsMonthly(true)}
                          className={`py-2 text-xs font-semibold rounded-lg transition-colors ${isMonthly
                              ? "bg-white shadow-sm text-navy"
                              : "text-ink-soft hover:text-ink"
                            }`}
                        >
                          Monthly Support
                        </button>
                      </div>
                    </div>

                    {/* Preset Amounts */}
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-navy uppercase tracking-wider block">
                        Select Amount (INR)
                      </label>
                      <div className="grid grid-cols-4 gap-2">
                        {presets.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => {
                              setAmount(preset);
                              setCustomAmount("");
                              setAmountError("");
                            }}
                            className={`py-3 text-xs font-mono font-bold rounded-xl transition-colors border ${amount === preset && !customAmount
                                ? "bg-navy border-navy text-white"
                                : "bg-white border-line text-ink hover:bg-paper"
                              }`}
                          >
                            ₹{preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Custom Amount */}
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-navy uppercase tracking-wider block">
                        Or Custom Amount (₹)
                      </label>
                      <input
                        type="number"
                        min={MIN_DONATION}
                        step="1"
                        value={customAmount}
                        onChange={(e) => {
                          setCustomAmount(e.target.value);
                          setAmount("");
                          setAmountError("");
                        }}
                        placeholder={`Minimum ₹${MIN_DONATION}`}
                        className={`w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-ink placeholder-ink-soft/60 focus:outline-none focus:ring-2 ${amountError
                            ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                            : "border-line focus:border-teal focus:ring-teal/10"
                          }`}
                      />
                      {amountError && (
                        <p className="text-xs text-red-600 font-medium">{amountError}</p>
                      )}
                    </div>

                    {/* Program Selector */}
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-navy uppercase tracking-wider block">
                        Allocate Donation
                      </label>
                      <select
                        value={projectName}
                        onChange={(e) => setProjectName(e.target.value)}
                        disabled={projectsLoading}
                        className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink focus:outline-none focus:border-teal focus:ring-2 focus:ring-teal/10 disabled:opacity-60"
                      >
                        <option value="general">
                          General Pool (Highly Recommended)
                        </option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title}
                          </option>
                        ))}
                        {!projectsLoading &&
                          projectName !== "general" &&
                          !selectedProject && (
                            <option value={projectName}>
                              Selected Project
                            </option>
                          )}
                      </select>
                    </div>

                    {/* Donor Info */}
                    <div className="space-y-4 border-t border-line pt-6">
                      <h4 className="text-xs font-semibold text-navy uppercase tracking-wider">
                        Donor Details
                      </h4>

                      <div className="space-y-1">
                        <input
                          type="text"
                          required
                          value={donorName}
                          onChange={(e) => setDonorName(e.target.value)}
                          placeholder="Full Name"
                          className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink focus:outline-none focus:border-teal focus:ring-2 focus:ring-teal/10"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <input
                            type="email"
                            required
                            value={donorEmail}
                            onChange={(e) => setDonorEmail(e.target.value)}
                            placeholder="Email Address"
                            className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink focus:outline-none focus:border-teal focus:ring-2 focus:ring-teal/10"
                          />
                        </div>
                        <div className="space-y-1">
                          <input
                            type="tel"
                            required
                            value={donorPhone}
                            onChange={(e) => setDonorPhone(e.target.value)}
                            placeholder="Phone Number"
                            className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink focus:outline-none focus:border-teal focus:ring-2 focus:ring-teal/10"
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-navy hover:bg-navy-deep text-white py-3.5 rounded-xl font-bold text-sm transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-60 disabled:hover:translate-y-0 shadow-diffused flex items-center justify-center gap-2"
                    >
                      {loading
                        ? "Processing Secure Payment..."
                        : isMonthly
                          ? `Authorize ${formatCurrency(getFinalAmount())}/month`
                          : `Donate ${formatCurrency(getFinalAmount())} Now`}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showAuthGate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 backdrop-blur-sm px-6">
          <div className="w-full max-w-sm bg-white border border-line rounded-2xl p-8 shadow-diffused relative">
            <button
              onClick={() => setShowAuthGate(false)}
              className="absolute top-4 right-4 text-ink-soft hover:text-ink"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold/10 mb-4">
              <Heart className="h-6 w-6 text-gold-deep" />
            </div>
            <h3 className="text-lg font-serif font-semibold text-navy text-center">
              Please Sign In to Donate
            </h3>
            <p className="mt-2 text-sm text-ink-soft text-center leading-relaxed">
              Create a free account or sign in first, so we can link this donation and your
              tax receipt to your profile.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <Link
                href="/signup?redirect=/donate"
                className="flex items-center justify-center gap-2 bg-navy hover:bg-navy-deep text-white py-3 rounded-xl font-semibold text-sm transition-colors"
              >
                <UserPlus className="h-4 w-4" />
                Create an Account
              </Link>
              <Link
                href="/login?redirect=/donate"
                className="flex items-center justify-center gap-2 border border-line text-navy hover:bg-paper-dim py-3 rounded-xl font-semibold text-sm transition-colors"
              >
                <LogIn className="h-4 w-4" />
                Log In
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function DonatePage() {
  return (
    <Suspense fallback={null}>
      <DonateForm />
    </Suspense>
  );
}
