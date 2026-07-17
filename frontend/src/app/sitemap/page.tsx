"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export default function SitemapPage() {
  const categories = [
    {
      title: "Core Pages",
      links: [
        { name: "Home Dashboard", href: "/" },
        { name: "Projects Catalog", href: "/projects" },
        { name: "Photo Gallery", href: "/gallery" },
        { name: "Stories & Blogs", href: "/stories" },
        { name: "About Foundation", href: "/about" },
        { name: "Contact Center", href: "/contact" },
      ],
    },
    {
      title: "User Portals",
      links: [
        { name: "Donate Now", href: "/donate" },
        { name: "Donor Sign In", href: "/login" },
        { name: "Donor Sign Up", href: "/signup" },
      ],
    },
    {
      title: "Legal Policies",
      links: [
        { name: "Privacy Policy", href: "/privacypolicy" },
        { name: "Terms of Service", href: "/terms" },
      ],
    },
  ];

  return (
    <div className="bg-paper text-ink min-h-screen py-24 px-6 lg:px-16 selection:bg-gold/20 select-none">
      <div className="mx-auto max-w-5xl">
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-16 lg:gap-24 items-start">
          
          {/* Left Column: Sticky Title & Live Index Counter */}
          <aside className="lg:sticky lg:top-24 space-y-8">
            <div className="space-y-4">
              <span className="text-[10px] font-mono tracking-[0.2em] text-gold uppercase font-bold block">
                Platform Index
              </span>
              <h1 className="text-5xl font-serif font-black text-navy tracking-tight leading-none">
                Sitemap
              </h1>
              <p className="text-sm text-ink-soft/80 leading-relaxed font-sans pt-2">
                A clean, typographically aligned directory indexing all active client routes, checkout gates, and compliance portals.
              </p>
            </div>

            {/* High-end clean index badge */}
            <div className="inline-flex flex-col gap-1 border-l-2 border-gold pl-4 py-1">
              <span className="text-2xl font-serif font-black text-navy leading-none">11 Pages</span>
              <span className="text-[9px] font-mono tracking-widest text-ink-soft/50 uppercase">
                Active & Live
              </span>
            </div>
          </aside>

          {/* Right Column: Premium Table of Contents style link tree */}
          <div className="lg:col-span-2 space-y-16">
            {categories.map((category, index) => (
              <section key={index} className="space-y-6">
                
                {/* Category Header */}
                <div className="flex items-center gap-3">
                  <h2 className="text-xs font-mono tracking-widest text-navy uppercase font-black">
                    {category.title}
                  </h2>
                  <div className="grow border-b border-line/45" />
                </div>

                {/* Table of Contents Leader Link Tree */}
                <div className="flex flex-col gap-y-2">
                  {category.links.map((link, lIndex) => (
                    <Link
                      key={lIndex}
                      href={link.href}
                      className="group flex items-baseline justify-between py-2 rounded-sm transition-all duration-200"
                    >
                      {/* Name of Page */}
                      <span className="text-sm font-semibold text-navy/95 group-hover:text-gold transition-colors duration-200 font-sans">
                        {link.name}
                      </span>

                      {/* Dotted Leader Line (Editorial connecting line) */}
                      <span className="grow border-b border-dotted border-line/50 mx-4 group-hover:border-gold/40 transition-colors duration-200 h-1" />

                      {/* URL Path & Slide Indicator */}
                      <div className="flex items-center gap-2 font-mono text-[11px] text-ink-soft/50 group-hover:text-gold transition-all duration-200">
                        <span className="transform group-hover:translate-x-[-2px] transition-transform duration-200">
                          {link.href}
                        </span>
                        <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                      </div>
                    </Link>
                  ))}
                </div>

              </section>
            ))}
          </div>

        </div>

      </div>
    </div>
  );
}
