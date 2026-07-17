"use client";

import React, { use, useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  ArrowLeft, 
  Calendar, 
  User, 
  MapPin, 
  Share2, 
  Check, 
  Heart, 
  Loader2, 
  AlertCircle 
} from "lucide-react";
import { API_BASE_URL } from "@/lib/api";
import { sanitizeHtml } from "@/lib/sanitize";

interface BlogCategory {
  id: string;
  name: string;
  slug: string;
}

interface BlogAuthor {
  id: string;
  name: string;
}

interface BlogDetails {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  coverImage: string | null;
  createdAt: string;
  category: BlogCategory;
  author: BlogAuthor;
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default function StoryDetailPage({ params }: PageProps) {
  const { slug } = use(params);
  const router = useRouter();
  const [blog, setBlog] = useState<BlogDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    async function fetchBlog() {
      setLoading(true);
      setErrorMsg("");
      try {
        const res = await fetch(`${API_BASE_URL}/blogs/${slug}`);
        if (!res.ok) {
          if (res.status === 404) {
            throw new Error("Story not found");
          }
          throw new Error("Could not retrieve story details.");
        }
        const data = await res.json();
        if (active) {
          setBlog(data);
        }
      } catch (err) {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : "An error occurred.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchBlog();
    return () => {
      active = false;
    };
  }, [slug]);

  const handleShare = async () => {
    if (!blog) return;
    const shareUrl = window.location.href;
    const shareData = {
      title: blog.title,
      text: blog.excerpt || "Read this inspiring impact story from the field by VBGS Charitable Trust.",
      url: shareUrl,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // Fall back to clipboard if sharing fails or is cancelled
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert("Unable to copy link. Please copy the URL from your address bar.");
    }
  };

  if (loading) {
    return (
      <div className="bg-paper min-h-screen flex items-center justify-center gap-3">
        <Loader2 className="h-6 w-6 text-navy animate-spin" />
        <span className="font-mono text-xs font-bold text-ink-soft uppercase tracking-widest">
          Loading Story Details...
        </span>
      </div>
    );
  }

  if (errorMsg || !blog) {
    return (
      <div className="bg-paper min-h-screen flex items-center justify-center px-6">
        <div className="w-full max-w-md bg-white border border-line rounded-2xl p-8 text-center space-y-6 shadow-diffused">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-serif font-semibold text-navy">
              {errorMsg === "Story not found" ? "Story Not Found" : "Retrieval Failed"}
            </h1>
            <p className="mt-2 text-sm text-ink-soft leading-relaxed">
              {errorMsg === "Story not found"
                ? "The impact story you are looking for does not exist or may have been archived."
                : "We encountered an issue downloading the story. Please check your internet connection and try again."}
            </p>
          </div>
          <Link
            href="/stories"
            className="inline-flex items-center gap-2 bg-navy hover:bg-navy-deep text-white px-6 py-3 rounded-xl font-semibold text-xs transition-colors shadow-diffused"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Stories
          </Link>
        </div>
      </div>
    );
  }

  // Parse tag/excerpt if stored as "Tag: <tag> | <excerpt>"
  let displayTag = "Outreach Program";
  let cleanExcerpt = blog.excerpt || "";
  if (blog.excerpt && blog.excerpt.startsWith("Tag: ")) {
    const parts = blog.excerpt.split(" | ");
    displayTag = parts[0].replace("Tag: ", "");
    cleanExcerpt = parts.slice(1).join(" | ");
  }

  return (
    <article className="bg-paper min-h-screen py-10 sm:py-16">
      <div className="mx-auto max-w-4xl px-6 lg:px-8 space-y-8">
        
        {/* Back and Share actions */}
        <div className="flex justify-between items-center pb-4 border-b border-line">
          <Link
            href="/stories"
            className="inline-flex items-center gap-2 text-navy hover:text-teal font-semibold text-xs transition-colors uppercase tracking-wider font-mono"
          >
            <ArrowLeft className="h-4 w-4" /> All Stories
          </Link>
          <button
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-line rounded-xl text-navy hover:border-ink font-semibold text-xs transition-colors bg-white shadow-sm"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-teal" />
                Link Copied
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                Share Story
              </>
            )}
          </button>
        </div>

        {/* Editorial Header */}
        <div className="space-y-4">
          <span className="inline-block bg-gold text-navy text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest font-sans">
            {displayTag}
          </span>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-semibold text-navy leading-tight tracking-tight">
            {blog.title}
          </h1>
          {cleanExcerpt && (
            <p className="text-base sm:text-lg text-ink-soft italic font-serif leading-relaxed pl-4 border-l-4 border-gold">
              {cleanExcerpt}
            </p>
          )}
          
          {/* Metadata */}
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-ink-soft pt-2 font-mono">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-gold-deep" />
              {new Date(blog.createdAt).toLocaleDateString("en-US", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </span>
            <span className="flex items-center gap-1.5">
              <User className="h-4 w-4 text-gold-deep" />
              By {blog.author.name}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-gold-deep" />
              Andhra Pradesh, India
            </span>
          </div>
        </div>

        {/* Main Cover Image */}
        {blog.coverImage && (
          <div className="relative h-[250px] sm:h-[400px] w-full rounded-2xl overflow-hidden shadow-diffused border border-line bg-navy-deep">
            <Image
              src={blog.coverImage}
              alt={blog.title}
              fill
              priority
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 896px"
            />
          </div>
        )}

        {/* Article Body */}
        <div 
          className="prose prose-navy max-w-none text-ink-soft leading-relaxed text-[15px] sm:text-base font-serif space-y-6 pt-4 
            [&_p]:my-4 [&_p]:leading-relaxed
            [&_a]:text-teal [&_a]:underline hover:[&_a]:text-teal-dark
            [&_strong]:font-semibold [&_strong]:text-navy
            [&_h2]:text-xl [&_h2]:font-serif [&_h2]:font-bold [&_h2]:text-navy [&_h2]:mt-8 [&_h2]:mb-4
            [&_h3]:text-lg [&_h3]:font-serif [&_h3]:font-semibold [&_h3]:text-navy [&_h3]:mt-6 [&_h3]:mb-3
            [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1.5 [&_ul]:my-4
            [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-1.5 [&_ol]:my-4
            [&_li]:pl-1
            [&_blockquote]:border-l-4 [&_blockquote]:border-gold [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-ink-soft [&_blockquote]:my-6"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(blog.content) }}
        />

        {/* Bottom Call to Action (CTA) */}
        <div className="mt-12 bg-white border border-line rounded-2xl p-8 text-center space-y-5 shadow-diffused">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold/10">
            <Heart className="h-6 w-6 text-gold-deep fill-gold-deep" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h3 className="text-lg font-serif font-semibold text-navy">
              Inspired by Lakshmi &amp; Our Outreach Work?
            </h3>
            <p className="text-xs text-ink-soft leading-relaxed">
              Your donations directly fund our ground operations. Make a recurring or one-time donation to keep these programs active.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/donate"
              className="bg-navy hover:bg-navy-deep text-white px-6 py-3 rounded-xl font-semibold text-xs shadow-diffused transition-transform hover:-translate-y-0.5"
            >
              Donate to general fund
            </Link>
            <Link
              href="/projects"
              className="border border-line hover:border-ink text-navy px-6 py-3 rounded-xl font-semibold text-xs transition-colors bg-white"
            >
              Explore other campaigns
            </Link>
          </div>
        </div>

      </div>
    </article>
  );
}
