"use client";
import { API_BASE_URL } from "@/lib/api";


import React, { useEffect, useState } from "react";
import { Plus, Trash2, Edit2, Calendar, CheckCircle2, XCircle, ArrowLeft } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { RichTextEditor } from "@/components/ui/RichTextEditor";

interface BlogCategory {
  id: string;
  name: string;
  slug: string;
}

interface BlogAuthor {
  id: string;
  name: string;
  email: string;
}

interface Blog {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  coverImage: string | null;
  published: boolean;
  category: BlogCategory;
  author: BlogAuthor;
  createdAt: string;
}

// Strips HTML tags so the 100-char minimum reflects actual written content,
// not markup - "<p></p>" repeated shouldn't count as a story.
function getPlainTextLength(html: string): number {
  return html.replace(/<[^>]*>/g, "").trim().length;
}

export default function AdminStoriesPanel() {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Form State
  const [title, setTitle] = useState("");
  const [categoryKey, setCategoryKey] = useState("education");
  const [tag, setTag] = useState(""); // Excerpt will be description, tag will be parsed or customized
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [published, setPublished] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchBlogs = async () => {
    setLoading(true);
    setErrorMsg("");
    const token = sessionStorage.getItem("admin_token");

    try {
      const res = await fetch(`${API_BASE_URL}/admin/blogs`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error("Failed to load stories.");
      }

      const data = await res.json();
      setBlogs(data);
    } catch {
      setErrorMsg("Failed to retrieve stories from the database.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) {
        fetchBlogs();
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleEditClick = (blog: Blog) => {
    setEditingId(blog.id);
    setTitle(blog.title);
    setCategoryKey(blog.category.slug || "education");
    
    // Parse tag and excerpt from excerpt field if stored as "Tag: <tag> | <excerpt>"
    if (blog.excerpt && blog.excerpt.startsWith("Tag: ")) {
      const parts = blog.excerpt.split(" | ");
      const parsedTag = parts[0].replace("Tag: ", "");
      const parsedExcerpt = parts.slice(1).join(" | ");
      setTag(parsedTag);
      setExcerpt(parsedExcerpt);
    } else {
      setTag("");
      setExcerpt(blog.excerpt || "");
    }
    
    setContent(blog.content);
    setCoverImage(blog.coverImage || "");
    setPublished(blog.published);
    setShowForm(true);
    setErrorMsg("");
    setSuccessMsg("");
  };

  const handleCreateBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !content) return;
    if (getPlainTextLength(content) < 100) {
      setErrorMsg("Story content must be at least 100 characters.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");
    const token = sessionStorage.getItem("admin_token");

    const customSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    // Excerpt will save both the custom tag and the actual excerpt description, or we format it.
    // Let's store tag in excerpt by prefixing it, e.g., Tag: <tag> | <excerpt>
    const fullExcerpt = tag ? `Tag: ${tag} | ${excerpt}` : excerpt;

    try {
      const url = editingId
        ? `${API_BASE_URL}/admin/blogs/${editingId}`
        : `${API_BASE_URL}/admin/blogs`;
      
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          slug: customSlug,
          content,
          excerpt: fullExcerpt,
          coverImage: coverImage || "https://images.unsplash.com/photo-1542810634-71277d95dcbb?q=80&w=1400",
          published,
          categoryKey,
        }),
      });

      if (!res.ok) {
        throw new Error(`Failed to ${editingId ? "update" : "publish"} story.`);
      }

      setSuccessMsg(`Story ${editingId ? "updated" : "published"} successfully!`);
      setShowForm(false);
      
      // Reset Form fields
      setEditingId(null);
      setTitle("");
      setCategoryKey("education");
      setTag("");
      setExcerpt("");
      setContent("");
      setCoverImage("");
      setPublished(true);

      // Refresh list
      fetchBlogs();
    } catch {
      setErrorMsg(`Failed to ${editingId ? "update" : "publish"} the story on the server.`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteBlog = async (id: string) => {
    if (!confirm("Are you sure you want to delete this story?")) return;

    setErrorMsg("");
    setSuccessMsg("");
    const token = sessionStorage.getItem("admin_token");

    try {
      const res = await fetch(`${API_BASE_URL}/admin/blogs/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error("Failed to delete.");
      }

      setSuccessMsg("Story deleted successfully.");
      setBlogs((prev) => prev.filter((b) => b.id !== id));
    } catch {
      setErrorMsg("Failed to delete the story from the database.");
    }
  };

  // Helper to extract tag and clean excerpt
  const parseExcerpt = (rawExcerpt: string | null) => {
    if (!rawExcerpt) return { tag: "General Story", excerpt: "" };
    if (rawExcerpt.startsWith("Tag: ")) {
      const parts = rawExcerpt.split(" | ");
      const tagPart = parts[0].replace("Tag: ", "");
      const excerptPart = parts.slice(1).join(" | ");
      return { tag: tagPart, excerpt: excerptPart };
    }
    return { tag: "General Story", excerpt: rawExcerpt };
  };

  if (loading) {
    return (
      <div className="py-24 flex items-center justify-center gap-3">
        <span className="h-2 w-2 rounded-full bg-gold animate-pulse" />
        <p className="font-mono text-xs text-ink-soft uppercase tracking-wider">
          Loading stories and diaries...
        </p>
      </div>
    );
  }

  const inputClasses =
    "w-full rounded-xl border border-line bg-paper-dim/40 px-4 py-3 text-sm text-ink placeholder:text-ink-soft/50 outline-none focus:border-navy focus:bg-white focus:ring-4 focus:ring-navy/5 transition duration-200";

  // Category-specific styles for border cards — kept restrained and tied to the brand palette
  const getCategoryBg = (catSlug: string) => {
    switch (catSlug) {
      case "empowerment":
        return "bg-gold/5 border-gold/20";
      case "health":
        return "bg-teal/5 border-teal/15";
      case "food":
        return "border-line";
      default:
        return "bg-navy/[0.03] border-navy/10";
    }
  };

  const getCategoryText = (catSlug: string) => {
    switch (catSlug) {
      case "empowerment":
        return "text-gold-deep";
      case "health":
        return "text-teal";
      case "food":
        return "text-ink-soft";
      default:
        return "text-navy";
    }
  };

  return (
    <div className="space-y-8 font-sans text-ink">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] font-bold tracking-widest text-gold-deep uppercase">
            Editorial
          </p>
          <h1 className="text-3xl font-serif font-semibold text-navy mt-1.5 leading-tight">
            Manage Stories
          </h1>
          <p className="mt-2 text-xs text-ink-soft max-w-xl">
            Publish impact diaries, operational stories, and project logs to the public Stories page.
          </p>
        </div>

        {!showForm && (
          <button
            onClick={() => {
              setEditingId(null);
              setTitle("");
              setCategoryKey("education");
              setTag("");
              setExcerpt("");
              setContent("");
              setCoverImage("");
              setPublished(true);
              setShowForm(true);
            }}
            className="inline-flex items-center gap-2 bg-navy hover:bg-navy-deep text-white px-5 py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all duration-200 hover:-translate-y-0.5 shadow-sm shrink-0 font-mono"
          >
            <Plus size={14} /> Write diary post
          </button>
        )}
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl border border-teal/20 bg-teal/5 text-xs text-teal leading-relaxed font-semibold">
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700 leading-relaxed font-semibold">
          {errorMsg}
        </div>
      )}

      {showForm ? (
        /* Create/Edit Story Form */
        <div className="bg-white border border-line rounded-2xl p-6 md:p-8 shadow-diffused space-y-6">
          <div className="flex items-center gap-3 border-b border-line pb-5 mb-2">
            <button
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="p-2 hover:bg-paper-dim rounded-xl transition-colors text-ink-soft hover:text-ink border border-line bg-white"
            >
              <ArrowLeft size={14} />
            </button>
            <div>
              <h3 className="text-sm font-bold text-ink">
                {editingId ? "Edit diary post" : "Write a new diary post"}
              </h3>
              <p className="text-xs text-ink-soft">
                {editingId ? "Modify this operational updates story from the ground." : "Share an inspiring operational updates story from the ground."}
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateBlog} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className="block text-[10px] font-mono font-bold text-navy uppercase tracking-widest">Story Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Lakshmi got a sewing machine..."
                  className={inputClasses}
                />
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-mono font-bold text-navy uppercase tracking-widest">Category</label>
                <select
                  value={categoryKey}
                  onChange={(e) => setCategoryKey(e.target.value)}
                  className={inputClasses}
                >
                  <option value="education">Education</option>
                  <option value="health">Health & Healthcare</option>
                  <option value="food">Child Nutrition Welfare</option>
                  <option value="empowerment">Widow Empowerment</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className="block text-[10px] font-mono font-bold text-navy uppercase tracking-widest">Project Tag / Subheader</label>
                <input
                  type="text"
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  placeholder="e.g. Widow Empowerment Project"
                  className={inputClasses}
                />
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-mono font-bold text-navy uppercase tracking-widest">Cover Image URL</label>
                <input
                  type="url"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="e.g. https://images.unsplash.com/..."
                  className={inputClasses}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-[10px] font-mono font-bold text-navy uppercase tracking-widest">Excerpt / Short Summary</label>
              <input
                type="text"
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="A look at how your donations to our Sewing Machines project created self-sustaining lives..."
                className={inputClasses}
              />
            </div>

            <div className="space-y-2">
              <label className="block text-[10px] font-mono font-bold text-navy uppercase tracking-widest">Story Content</label>
              <RichTextEditor
                value={content}
                onChange={setContent}
                placeholder="Detail the field impact. Use readable, editorial sentences..."
              />
              <p className="text-[10px] text-ink-soft">
                {getPlainTextLength(content)} characters (minimum 100 required)
              </p>
            </div>

            <div className="flex items-center justify-between gap-6 pt-5 border-t border-line">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="rounded border-line text-navy focus:ring-navy h-4.5 w-4.5"
                />
                <span className="text-[10px] font-mono font-bold text-navy uppercase tracking-widest">
                  Publish Immediately
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="bg-navy hover:bg-navy-deep text-white px-6 py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all duration-200 hover:-translate-y-0.5 shadow-sm disabled:opacity-50 font-mono"
              >
                {submitting ? (editingId ? "Updating..." : "Publishing...") : (editingId ? "Update diary" : "Publish diary")}
              </button>
            </div>
          </form>
        </div>
      ) : (
        /* Stories List Display */
        <div className="space-y-4">
          {blogs.map((item) => {
            const parsed = parseExcerpt(item.excerpt);
            return (
              <div
                key={item.id}
                className={`bg-white border rounded-2xl p-6 shadow-diffused flex flex-col gap-4 hover:border-navy/15 transition-all duration-300 ${getCategoryBg(item.category.slug)}`}
              >
                {/* Header Row: Badges on left, action buttons on right */}
                <div className="flex justify-between items-start gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center text-[9px] font-mono font-bold bg-white border border-line px-2.5 py-1 rounded-lg uppercase tracking-widest ${getCategoryText(item.category.slug)}`}>
                      {item.category.name}
                    </span>
                    {item.published ? (
                      <StatusBadge tone="success" icon={<CheckCircle2 size={11} />}>
                        Live Published
                      </StatusBadge>
                    ) : (
                      <StatusBadge tone="neutral" icon={<XCircle size={11} />}>
                        Draft
                      </StatusBadge>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleEditClick(item)}
                      className="p-2 bg-white hover:bg-paper-dim text-ink-soft hover:text-navy rounded-xl border border-line hover:border-navy/20 transition-all duration-200 hover:-translate-y-0.5"
                      title="Edit story"
                    >
                      <Edit2 size={13} />
                    </button>
                    <button
                      onClick={() => handleDeleteBlog(item.id)}
                      className="p-2 bg-white hover:bg-red-50 text-ink-soft hover:text-red-500 rounded-xl border border-line hover:border-red-200 transition-all duration-200 hover:-translate-y-0.5"
                      title="Delete story"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {/* Content Area */}
                <div className="space-y-2">
                  <h3 className="font-sans font-bold text-ink text-lg leading-tight tracking-tight wrap-break-word">
                    {item.title}
                  </h3>

                  <p className="text-[13px] text-ink-soft leading-relaxed max-w-2xl italic font-serif wrap-break-word">
                    &ldquo;{parsed.excerpt}&rdquo;
                  </p>
                </div>

                {/* Meta Footer */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-y-2 text-[10.5px] text-ink-soft font-mono pt-3 border-t border-line">
                  <span className="flex items-center gap-1.5">
                    <Calendar size={13} className="text-gold-deep" />
                    {new Date(item.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                  <span>
                    Author: <strong className="text-ink font-bold">{item.author.name}</strong>
                  </span>
                  <span>
                    Tag: <strong className="text-ink font-bold">{parsed.tag}</strong>
                  </span>
                </div>
              </div>
            );
          })}

          {blogs.length === 0 && (
            <div className="bg-white border border-dashed border-line rounded-2xl p-14 text-center text-ink-soft text-xs">
              No outreach stories written yet. Click &quot;Write diary post&quot; above to begin.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
