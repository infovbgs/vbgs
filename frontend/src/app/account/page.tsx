"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { ReviewPanel } from "@/components/account/ReviewPanel";
import { ProfileSummary } from "@/components/account/ProfileSummary";
import { DonationHistory, type MyDonation } from "@/components/account/DonationHistory";

export default function AccountPage() {
  const router = useRouter();
  const { accessToken, isAuthenticated, loading: authLoading, logout } = useAuth();
  const [donations, setDonations] = useState<MyDonation[]>([]);
  const [donationsLoading, setDonationsLoading] = useState(true);
  const [donationsError, setDonationsError] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login?redirect=/account");
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    apiFetch<MyDonation[]>("/me/donations", {}, accessToken)
      .then((data) => {
        if (active) setDonations(data);
      })
      .catch(() => {
        if (active) setDonationsError(true);
      })
      .finally(() => {
        if (active) setDonationsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accessToken]);

  const stats = useMemo(() => {
    const successful = donations.filter((d) => d.status === "SUCCESS");
    return {
      totalDonated: successful.reduce((sum, d) => sum + d.amount, 0),
      donationCount: successful.length,
      monthlyCount: successful.filter((d) => d.isMonthly).length,
    };
  }, [donations]);

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-[calc(100vh-78px)] flex items-center justify-center">
        <p className="font-mono text-xs text-ink-soft uppercase tracking-widest animate-pulse">
          Loading your profile...
        </p>
      </div>
    );
  }

  return (
    <div className="bg-paper min-h-screen py-12 md:py-16">
      <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-6 lg:px-8 space-y-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold tracking-wider text-gold-deep uppercase">
              My Profile
            </p>
            <h1 className="text-2xl md:text-3xl font-serif font-semibold text-navy mt-1.5">
              Account Overview
            </h1>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors shrink-0"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Log Out</span>
          </button>
        </div>

        <ProfileSummary stats={stats} />
        <DonationHistory donations={donations} loading={donationsLoading} error={donationsError} />
        <ReviewPanel />
      </div>
    </div>
  );
}
