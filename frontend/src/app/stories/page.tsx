"use client";
import { API_BASE_URL } from "@/lib/api";


import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { sanitizeHtml } from "@/lib/sanitize";

interface Story {
  id: string;
  slug: string;
  category: string;
  tag: string;
  title: string;
  excerpt: string;
  body: string; // short 2-line preview of the actual story
  date: string;
  author: string;
  location: string;
  photo: string;
  featured?: boolean;
}

interface RawBlog {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content?: string;
  createdAt: string;
  category?: { slug: string };
  author?: { name: string };
  coverImage?: string | null;
  published?: boolean;
}

const PAGE_SIZE = 9;

function mapBlog(b: RawBlog): Story {
  let tagVal = "Outreach Program";
  let excerptVal = b.excerpt || "";
  if (b.excerpt && b.excerpt.startsWith("Tag: ")) {
    const parts = b.excerpt.split(" | ");
    tagVal = parts[0].replace("Tag: ", "");
    excerptVal = parts.slice(1).join(" | ");
  }
  return {
    id: b.id,
    slug: b.slug,
    category: b.category?.slug || "education",
    tag: tagVal,
    title: b.title,
    excerpt: excerptVal,
    body: excerptVal,
    date: new Date(b.createdAt).toLocaleDateString("en-US", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
    author: b.author?.name || "VBGS Team",
    location: "Andhra Pradesh",
    photo: b.coverImage || "https://images.unsplash.com/photo-1542810634-71277d95dcbb?q=80&w=1400",
    featured: b.published,
  };
}

export default function StoriesPage() {
  const [list, setList] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    let activeEffect = true;
    const fetchStories = async () => {
      await Promise.resolve();
      try {
        const res = await fetch(`${API_BASE_URL}/blogs?page=1&limit=${PAGE_SIZE}`);
        if (res.ok) {
          const data: { items: RawBlog[]; hasMore: boolean } = await res.json();
          if (activeEffect) {
            setList(data.items.map(mapBlog));
            setHasMore(data.hasMore);
            setPage(1);
          }
        }
      } catch {
        // Network/API error — keep list empty
      } finally {
        if (activeEffect) setLoading(false);
      }
    };
    fetchStories();
    return () => {
      activeEffect = false;
    };
  }, []);

  const handleLoadMore = async () => {
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const res = await fetch(`${API_BASE_URL}/blogs?page=${nextPage}&limit=${PAGE_SIZE}`);
      if (res.ok) {
        const data: { items: RawBlog[]; hasMore: boolean } = await res.json();
        setList((prev) => [...prev, ...data.items.map(mapBlog)]);
        setHasMore(data.hasMore);
        setPage(nextPage);
      }
    } catch {
      // Network/API error — leave existing list as-is
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="bg-paper min-h-screen">
      {/* ── Page header ── */}
      <div className="border-b border-line py-14">
        <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-6 lg:px-8">
          <div className="max-w-2xl">
            <h1 className="text-4xl sm:text-5xl font-serif font-semibold text-navy leading-tight">
              From the field
            </h1>
            <p className="mt-4 text-base text-ink-soft leading-relaxed max-w-xl">
              Real moments from our work — the people we met, the problems we
              solved together, and what your donations actually look like on the
              ground.
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-6 lg:px-8 py-12">
        {/* ── Story grid ── */}
        {loading ? (
          <p className="text-center py-16 text-ink-soft text-sm">Loading stories…</p>
        ) : list.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {list.map((story) => (
              <Link
                key={story.id}
                href={`/stories/${story.slug}`}
                className="group bg-white border border-line rounded-2xl overflow-hidden shadow-diffused hover:-translate-y-1 transition-transform duration-300 cursor-pointer flex flex-col"
              >
                {/* Photo */}
                <div className="relative h-48 overflow-hidden bg-navy-deep">
                  <Image
                    src={story.photo}
                    alt={story.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(to top, rgba(14,23,41,0.45) 0%, transparent 60%)",
                    }}
                  />
                  <span className="absolute bottom-3 left-4 bg-gold text-navy text-[9px] font-bold px-2.5 py-1 rounded-full uppercase tracking-widest">
                    {story.tag}
                  </span>
                </div>

                {/* Text */}
                <div className="p-6 flex flex-col flex-1">
                  <h3 className="text-[15px] font-serif font-semibold text-navy leading-snug mb-2">
                    {story.title}
                  </h3>
                  <div
                    className="text-[13px] text-ink-soft leading-relaxed flex-1 line-clamp-4 [&_p]:my-1 [&_a]:underline [&_strong]:font-semibold"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(story.body) }}
                  />
                  <div className="pt-5 mt-5 border-t border-line flex justify-between items-center text-[11px] text-ink-soft">
                    <span>{story.location}</span>
                    <span>{story.date}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-center py-16 text-ink-soft text-sm">
            No stories yet.
          </p>
        )}

        {!loading && hasMore && (
          <div className="flex justify-center mt-12">
            <button
              onClick={handleLoadMore}
              disabled={loadingMore}
              className="px-6 py-3 rounded-xl border border-line bg-white text-sm font-semibold text-navy hover:bg-paper-dim transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loadingMore ? "Loading…" : "Load More Stories"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
