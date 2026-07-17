"use client";

import React, { useEffect, useState } from "react";
import { Quote, MessageSquareHeart } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { ReviewPanel } from "@/components/account/ReviewPanel";

interface ApprovedReview {
  id: string;
  name: string;
  role: string | null;
  quote: string;
  createdAt: string;
}

const accentCycle = ["teal", "gold", "navy"] as const;
type Accent = (typeof accentCycle)[number];

const accentStyles: Record<Accent, { ring: string; badge: string; icon: string }> = {
  teal: {
    ring: "border-teal/20",
    badge: "bg-teal/10 border-teal/30 text-teal",
    icon: "text-teal/50",
  },
  gold: {
    ring: "border-gold/25",
    badge: "bg-gold/15 border-gold/35 text-gold-deep",
    icon: "text-gold/60",
  },
  navy: {
    ring: "border-navy/15",
    badge: "bg-navy/10 border-navy/25 text-navy",
    icon: "text-navy/40",
  },
};

const getInitials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

function ReviewCard({
  item,
  accent,
  className = "w-[300px] sm:w-[340px]"
}: {
  item: ApprovedReview;
  accent: Accent;
  className?: string;
}) {
  const styles = accentStyles[accent];
  return (
    <div
      className={`relative ${className} shrink-0 bg-white border ${styles.ring} rounded-3xl p-8 flex flex-col justify-between overflow-hidden shadow-diffused`}
    >
      <Quote className={`${styles.icon} mb-6`} size={30} strokeWidth={1.5} aria-hidden="true" />

      <p className="relative text-[15px] leading-[1.75] text-ink-soft">
        &ldquo;{item.quote}&rdquo;
      </p>

      <div className="relative mt-8 pt-6 border-t border-line flex items-center gap-3">
        <div
          className={`h-10 w-10 shrink-0 rounded-full border flex items-center justify-center text-[12px] font-semibold ${styles.badge}`}
        >
          {getInitials(item.name)}
        </div>
        <div>
          <p className="font-semibold text-navy text-sm">{item.name}</p>
          <p className="text-[12px] text-ink-soft mt-0.5">{item.role || "Community member"}</p>
        </div>
      </div>
    </div>
  );
}

export const Testimonials: React.FC = () => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [reviews, setReviews] = useState<ApprovedReview[] | null>(null);

  // The review list is only for logged-out visitors (a public "social
  // proof" wall); signed-in users see the submit/edit form (ReviewPanel,
  // rendered further down) instead, so there's nothing to fetch for them.
  useEffect(() => {
    if (authLoading || isAuthenticated) return;
    let active = true;
    apiFetch<ApprovedReview[]>("/reviews")
      .then((data) => {
        if (active) setReviews(data);
      })
      .catch(() => {
        if (active) setReviews([]);
      });
    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated]);

  const list = reviews ?? [];
  // A marquee only reads well once there are enough cards to fill the loop -
  // with a handful of reviews it just leaves a huge empty gap next to a
  // single card, so fall back to a centered static grid instead.
  const useMarquee = list.length > 3;

  return (
    <section className="py-16 md:py-20 bg-paper border-t border-line overflow-hidden">
      <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-6 lg:px-8">
        {/* Public social-proof wall (heading + list) - logged-out visitors
            only. Signed-in users get just the submit/edit form below,
            which has its own heading, instead of this wall. */}
        {!isAuthenticated && (
          <>
            <div className="max-w-xl mb-12 text-center sm:text-left mx-auto sm:mx-0">
              <p className="font-mono text-xs font-semibold tracking-wider text-gold-deep uppercase">
                Community Voices
              </p>
              <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-navy leading-tight mt-2">
                People who&apos;ve seen it firsthand
              </h2>
              <p className="text-[14px] text-ink-soft mt-3 leading-relaxed">
                Real stories from donors, beneficiaries, and volunteers in our community.
              </p>
            </div>

            {reviews !== null && list.length === 0 && (
              <div className="mb-14 rounded-3xl border border-dashed border-line bg-white p-12 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/10 border border-gold/25 mb-4">
                  <MessageSquareHeart className="h-5 w-5 text-gold-deep" />
                </div>
                <p className="text-sm text-ink-soft max-w-sm mx-auto">
                  No stories yet — sign in to be the first to share yours.
                </p>
              </div>
            )}

            {list.length > 0 && useMarquee && (
              <div className="relative mb-14">
                <div className="pointer-events-none absolute inset-y-0 left-0 w-12 z-10 bg-linear-to-r from-paper to-transparent sm:w-24" />
                <div className="pointer-events-none absolute inset-y-0 right-0 w-12 z-10 bg-linear-to-l from-paper to-transparent sm:w-24" />

                <div className="overflow-hidden">
                  <div
                    className="auto-scroll-track flex w-max gap-8 pb-4"
                    style={{ animation: "marquee 40s linear infinite" }}
                  >
                    {[...list, ...list].map((item, index) => (
                      <ReviewCard
                        key={`${item.id}-${index}`}
                        item={item}
                        accent={accentCycle[index % accentCycle.length]}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {list.length > 0 && !useMarquee && (
              <div className="flex flex-wrap justify-center gap-8 mb-14">
                {list.map((item, index) => (
                  <ReviewCard key={item.id} item={item} accent={accentCycle[index % accentCycle.length]} />
                ))}
              </div>
            )}
          </>
        )}

        <ReviewPanel compact />
      </div>
    </section>
  );
};
