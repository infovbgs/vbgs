"use client";
import { API_BASE_URL } from "@/lib/api";


import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Progress } from "../ui/Progress";

interface FeaturedProject {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  goal: number;
  collected: number;
  supporters: number;
  coverImage?: string | null;
}

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

export const ProjectsPreview: React.FC = () => {
  const [top, setTop] = useState<FeaturedProject | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function fetchTopProject() {
      try {
        const res = await fetch(`${API_BASE_URL}/projects/search`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ category: "all" }),
        });

        if (res.ok) {
          const data = await res.json();
          if (active) {
            setTop(data[0] ?? null);
          }
        } else {
          if (active) setTop(null);
        }
      } catch {
        if (active) setTop(null);
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchTopProject();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <section className="py-14 bg-paper border-t border-line">
        <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
            <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-navy leading-tight">
              Most supported project
            </h2>
          </div>
          <div className="bg-white border border-line rounded-2xl overflow-hidden shadow-diffused min-h-[260px] lg:min-h-[320px] animate-pulse" />
        </div>
      </section>
    );
  }

  if (!top) {
    return null;
  }

  const pct = Math.round((top.collected / top.goal) * 100);

  return (
    <section className="py-14 bg-paper border-t border-line">
      <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-navy leading-tight">
            Most supported project
          </h2>
          <Link
            href="/projects"
            className="text-sm font-semibold text-navy hover:text-teal transition-colors shrink-0"
          >
            View all projects →
          </Link>
        </div>

        {/* Two-column card */}
        <div className="bg-white border border-line rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 shadow-diffused">
          {/* Left — visual panel */}
          <div
            style={
              top.coverImage
                ? {
                  backgroundImage: `linear-gradient(rgba(14, 23, 41, 0.45), rgba(14, 23, 41, 0.75)), url(${top.coverImage})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }
                : {}
            }
            className={`min-h-[260px] lg:min-h-[320px] flex flex-col justify-between p-8 ${!top.coverImage ? "bg-linear-to-br from-teal via-navy to-navy-deep" : ""
              }`}
          >
            <div className="flex items-center justify-between">
              <span className="bg-white/15 backdrop-blur-sm border border-white/20 text-white text-[10px] font-semibold px-3 py-1.5 rounded-full uppercase tracking-widest">
                {top.category}
              </span>
              <span className="text-white/55 text-[11px]">{top.location}</span>
            </div>
            <p className="text-xl font-serif font-semibold text-white leading-snug mt-auto">
              {top.title}
            </p>
          </div>

          {/* Right — details */}
          <div className="p-9 flex flex-col justify-between">
            <p className="text-[15px] leading-relaxed text-ink-soft wrap-break-word">
              {top.description}
            </p>

            <div className="mt-8 space-y-4">
              <div>
                <div className="flex justify-between text-[11px] font-semibold text-ink mb-2">
                  <span>{fmt(top.collected)} raised</span>
                  <span className="text-ink-soft">Goal: {fmt(top.goal)}</span>
                </div>
                <Progress value={pct} className="h-1.5 bg-paper-dim rounded-full" />
                <p className="text-[12px] text-ink-soft mt-2">
                  {fmt(top.goal - top.collected)} still needed ·{" "}
                  {top.supporters} supporters
                </p>
              </div>

              <div className="flex gap-3 pt-1">
                <Link
                  href={`/donate?project=${top.id}`}
                  className="bg-navy hover:bg-navy-deep text-white px-6 py-3 rounded-xl font-semibold text-sm transition-all hover:-translate-y-0.5 active:scale-95"
                >
                  Donate to this project
                </Link>
                <Link
                  href="/projects"
                  className="border border-line hover:border-navy text-navy px-6 py-3 rounded-xl font-semibold text-sm transition-colors"
                >
                  All projects
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
