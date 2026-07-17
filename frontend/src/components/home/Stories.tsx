"use client";
import { API_BASE_URL } from "@/lib/api";


import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

interface Story {
  slug: string;
  category: string;
  title: string;
  description: string;
  images: string[];
}

interface BlogApiItem {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  coverImage?: string | null;
  category?: { slug: string; name?: string };
}

function StoryCard({ story }: { story: Story }) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(
      () => setIdx((p) => (p + 1) % story.images.length),
      4000
    );
    return () => clearInterval(t);
  }, [story.images.length]);

  return (
    <Link href={`/stories/${story.slug}`} className="block">
      <article className="group relative h-[340px] rounded-2xl overflow-hidden shadow-diffused cursor-pointer hover:-translate-y-1 transition-transform duration-300 bg-navy-deep">
        {/* Stacked images — new fades IN on top of old, no white gap */}
        <AnimatePresence>
          <motion.img
            key={idx}
            src={story.images[idx]}
            alt={story.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
            className="absolute inset-0 w-full h-full object-cover"
          />
        </AnimatePresence>

        {/* Bottom dark gradient for text legibility */}
        <div
          className="absolute inset-0 z-10"
          style={{
            background:
              "linear-gradient(to top, rgba(14,23,41,0.95) 0%, rgba(14,23,41,0.55) 50%, rgba(14,23,41,0.1) 100%)",
          }}
        />

        {/* Bottom blur layer */}
        <div
          className="absolute inset-x-0 bottom-0 h-2/5 z-10"
          style={{
            backdropFilter: "blur(4px)",
            WebkitBackdropFilter: "blur(4px)",
            maskImage: "linear-gradient(to top, black 40%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to top, black 40%, transparent 100%)",
          }}
        />

        {/* Text overlay */}
        <div className="absolute inset-x-0 bottom-0 p-6 z-20">
          <span className="text-[10px] font-semibold text-gold uppercase tracking-widest block mb-2">
            {story.category}
          </span>
          <h4 className="text-[15px] font-serif font-semibold text-white leading-snug mb-2">
            {story.title}
          </h4>
          <p className="text-[12.5px] text-white/65 leading-relaxed mb-4">
            {story.description}
          </p>
          <span className="text-xs font-semibold text-white/50 group-hover:text-white transition-colors">
            Read more →
          </span>
        </div>
      </article>
    </Link>
  );
}

export const Stories: React.FC = () => {
  const [stories, setStories] = useState<Story[]>([]);

  useEffect(() => {
    let activeEffect = true;
    const fetchStories = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/blogs?page=1&limit=3`);
        if (res.ok) {
          const data: { items: BlogApiItem[] } = await res.json();
          if (Array.isArray(data.items) && activeEffect) {
            const mapped = data.items.map((b) => {
              let category = b.category?.name || "Outreach Program";
              let description = b.excerpt || "";
              if (b.excerpt && b.excerpt.startsWith("Tag: ")) {
                const parts = b.excerpt.split(" | ");
                category = parts[0].replace("Tag: ", "");
                description = parts.slice(1).join(" | ");
              }
              return {
                slug: b.slug,
                category,
                title: b.title,
                description,
                images: [
                  b.coverImage ||
                  "https://images.unsplash.com/photo-1576091160550-2173dba999ef?q=80&w=800&auto=format&fit=crop",
                ],
              };
            });
            setStories(mapped);
          }
        }
      } catch {
        // Network/API error — keep stories empty
      }
    };
    fetchStories();
    return () => {
      activeEffect = false;
    };
  }, []);

  if (stories.length === 0) return null;

  return (
    <section className="py-14 bg-paper border-t border-line">
      <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
          <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-navy leading-tight">
            Stories from the ground
          </h2>
          <Link
            href="/stories"
            className="text-sm font-semibold text-navy hover:text-teal transition-colors shrink-0"
          >
            All stories →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {stories.map((story, i) => (
            <StoryCard key={i} story={story} />
          ))}
        </div>
      </div>
    </section>
  );
};
