"use client";
import { API_BASE_URL } from "@/lib/api";


import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  Plus,
  Trash2,
  Image as ImageIcon,
  Video as VideoIcon,
  ArrowLeft,
  Play,
  Upload,
  Loader2,
  CheckCircle2,
  X,
  FilmIcon,
  ExternalLink,
  Eye,
} from "lucide-react";
import { gsap } from "gsap";

interface GalleryCategory {
  id: string;
  name: string;
  slug: string;
}

interface GalleryImage {
  id: string;
  url: string;
  title: string | null;
  category: GalleryCategory;
  createdAt: string;
}

interface GalleryVideo {
  id: string;
  title: string;
  youtubeUrl: string;
  thumbnailUrl: string | null;
  createdAt: string;
}

/* ─── Dropzone Component ──────────────────────────────────────────────────── */
function Dropzone({
  accept,
  inputId,
  label,
  hint,
  icon: Icon,
  uploadingFile,
  dragActive,
  onDrag,
  onDrop,
  onFileSelect,
}: {
  accept: string;
  inputId: string;
  label: string;
  hint: string;
  icon: React.ElementType;
  uploadingFile: boolean;
  dragActive: boolean;
  onDrag: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => Promise<void>;
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
}) {
  const zoneRef = useRef<HTMLDivElement>(null);
  const iconWrapRef = useRef<HTMLDivElement>(null);
  const ring1Ref = useRef<HTMLDivElement>(null);
  const ring2Ref = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  /* Entry animation */
  useEffect(() => {
    if (!zoneRef.current) return;
    gsap.fromTo(
      zoneRef.current,
      { opacity: 0, y: 12, scale: 0.98 },
      { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "power3.out" }
    );
  }, []);

  /* Drag state animation */
  useEffect(() => {
    if (!zoneRef.current || !iconWrapRef.current || !ring1Ref.current || !ring2Ref.current || !textRef.current) return;

    if (dragActive) {
      gsap.to(zoneRef.current, {
        scale: 1.012,
        borderColor: "#16213D",
        backgroundColor: "rgba(22,33,61,0.04)",
        boxShadow: "0 0 0 4px rgba(22,33,61,0.06), 0 16px 40px -8px rgba(22,33,61,0.12)",
        duration: 0.3,
        ease: "power2.out",
      });
      gsap.to(iconWrapRef.current, {
        y: -10,
        scale: 1.15,
        backgroundColor: "rgba(22,33,61,0.1)",
        duration: 0.3,
        ease: "back.out(1.7)",
      });
      gsap.to([ring1Ref.current, ring2Ref.current], {
        scale: 1,
        opacity: 1,
        duration: 0.35,
        ease: "power2.out",
        stagger: 0.06,
      });
      gsap.to(textRef.current, { color: "#16213D", duration: 0.2 });
    } else {
      gsap.to(zoneRef.current, {
        scale: 1,
        borderColor: "#dad8cc",
        backgroundColor: "rgba(236,234,224,0.4)",
        boxShadow: "none",
        duration: 0.25,
        ease: "power2.out",
      });
      gsap.to(iconWrapRef.current, {
        y: 0,
        scale: 1,
        backgroundColor: "rgba(236,234,224,0.8)",
        duration: 0.25,
        ease: "power2.out",
      });
      gsap.to([ring1Ref.current, ring2Ref.current], {
        scale: 0.85,
        opacity: 0,
        duration: 0.2,
        ease: "power2.in",
      });
      gsap.to(textRef.current, { color: "#565c56", duration: 0.2 });
    }
  }, [dragActive]);

  return (
    <div
      ref={zoneRef}
      onDragEnter={onDrag}
      onDragOver={onDrag}
      onDragLeave={onDrag}
      onDrop={onDrop}
      onClick={() => document.getElementById(inputId)?.click()}
      className="relative border-2 border-dashed rounded-2xl px-6 py-10 text-center cursor-pointer overflow-hidden select-none"
      style={{ borderColor: "#dad8cc", backgroundColor: "rgba(236,234,224,0.4)" }}
    >
      {/* Animated rings */}
      <div
        ref={ring1Ref}
        className="absolute inset-0 rounded-2xl border-2 border-navy/20 pointer-events-none"
        style={{ scale: 0.85, opacity: 0 }}
      />
      <div
        ref={ring2Ref}
        className="absolute -inset-1 rounded-2xl border border-navy/10 pointer-events-none"
        style={{ scale: 0.85, opacity: 0 }}
      />

      <input
        id={inputId}
        type="file"
        accept={accept}
        onChange={onFileSelect}
        className="hidden"
        onClick={(e) => e.stopPropagation()}
      />

      {uploadingFile ? (
        <div className="flex flex-col items-center gap-3 py-2">
          <div className="h-14 w-14 rounded-2xl bg-paper-dim flex items-center justify-center">
            <Loader2 className="h-6 w-6 text-navy animate-spin" />
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Uploading file…</p>
            <p className="text-[11px] text-ink-soft mt-0.5 font-mono uppercase tracking-wider">
              Please wait
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <div
            ref={iconWrapRef}
            className="h-14 w-14 rounded-2xl flex items-center justify-center transition-colors"
            style={{ backgroundColor: "rgba(236,234,224,0.8)" }}
          >
            <Icon className="h-6 w-6 text-ink-soft" />
          </div>
          <div ref={textRef} style={{ color: "#565c56" }}>
            <p className="text-sm font-semibold">
              {label}{" "}
              <span className="text-navy underline underline-offset-2 cursor-pointer">
                browse
              </span>
            </p>
            <p className="text-[11px] text-ink-soft mt-1 font-mono uppercase tracking-wider">
              {hint}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Preview Card ────────────────────────────────────────────────────────── */
function PreviewCard({
  url,
  filename,
  isVideo,
  onRemove,
}: {
  url: string;
  filename: string;
  isVideo: boolean;
  onRemove: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const lightboxRef = useRef<HTMLDivElement>(null);
  const lightboxImgRef = useRef<HTMLImageElement>(null);
  const lightboxVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 10, scale: 0.97 },
        { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: "back.out(1.4)" }
      );
    }
  }, []);

  /* Open lightbox with animation */
  const openLightbox = () => {
    setLightboxOpen(true);
  };

  useEffect(() => {
    const mediaEl = isVideo ? lightboxVideoRef.current : lightboxImgRef.current;
    if (lightboxOpen && lightboxRef.current && mediaEl) {
      gsap.fromTo(lightboxRef.current, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "power2.out" });
      gsap.fromTo(mediaEl, { scale: 0.88, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: "back.out(1.5)" });
    }
  }, [lightboxOpen, isVideo]);

  /* Close on Escape */
  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKey = (e: KeyboardEvent) => { if (e.key === "Escape") setLightboxOpen(false); };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxOpen]);

  const closeLightbox = () => {
    if (lightboxRef.current) {
      gsap.to(lightboxRef.current, { opacity: 0, duration: 0.2, ease: "power2.in", onComplete: () => setLightboxOpen(false) });
    } else {
      setLightboxOpen(false);
    }
  };

  return (
    <>
      <div
        ref={cardRef}
        className="flex items-center gap-4 p-4 bg-white rounded-xl border border-line shadow-sm"
      >
        {/* Thumbnail */}
        <div className="relative h-16 w-20 rounded-lg overflow-hidden bg-paper-dim shrink-0 flex items-center justify-center">
          {isVideo ? (
            <FilmIcon className="h-6 w-6 text-ink-soft" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt="Preview"
              className="h-full w-full object-cover"
            />
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-teal shrink-0" />
            <span className="text-[11px] font-bold text-teal uppercase tracking-wider font-mono">
              {isVideo ? "Video ready" : "Photo ready"}
            </span>
          </div>
          {/* Show original filename — not the raw server URL */}
          <p className="text-[12px] text-ink font-medium truncate">{filename}</p>
        </div>

        {/* Preview button (photos & videos) */}
        <button
          type="button"
          onClick={openLightbox}
          title={isVideo ? "Preview video" : "Preview image"}
          className="h-8 w-8 rounded-lg border border-line bg-white hover:bg-paper-dim hover:border-navy/20 text-ink-soft hover:text-navy flex items-center justify-center transition-all duration-200 shrink-0"
        >
          <Eye size={13} />
        </button>

        {/* Remove */}
        <button
          type="button"
          onClick={onRemove}
          className="h-8 w-8 rounded-lg border border-line bg-white hover:bg-red-50 hover:border-red-200 text-ink-soft hover:text-red-500 flex items-center justify-center transition-all duration-200 shrink-0"
        >
          <X size={13} />
        </button>
      </div>

      {/* ── Lightbox Modal ── */}
      {lightboxOpen && (
        <div
          ref={lightboxRef}
          className="fixed inset-0 z-9999 flex items-center justify-center p-4 sm:p-8"
          style={{ backgroundColor: "rgba(0,0,0,0.85)", backdropFilter: "blur(6px)" }}
          onClick={closeLightbox}
        >
          {/* Close button */}
          <button
            type="button"
            onClick={closeLightbox}
            className="absolute top-4 right-4 h-10 w-10 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-all duration-200 z-10"
          >
            <X size={18} />
          </button>

          {/* Image or Video */}
          {isVideo ? (
            <video
              ref={lightboxVideoRef}
              src={url}
              controls
              autoPlay
              onClick={(e) => e.stopPropagation()}
              className="max-w-full max-h-[88vh] rounded-2xl shadow-2xl"
              style={{ boxShadow: "0 32px 80px rgba(0,0,0,0.5)" }}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={lightboxImgRef}
              src={url}
              alt="Full preview"
              onClick={(e) => e.stopPropagation()}
              className="max-w-full max-h-[88vh] rounded-2xl object-contain shadow-2xl cursor-default"
              style={{ boxShadow: "0 32px 80px rgba(0,0,0,0.5)" }}
            />
          )}
        </div>
      )}
    </>
  );
}

/* ─── Main Page ───────────────────────────────────────────────────────────── */
export default function AdminGalleryPanel() {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [videos, setVideos] = useState<GalleryVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [type, setType] = useState<"image" | "video">("image");
  const [url, setUrl] = useState("");
  const [uploadedFilename, setUploadedFilename] = useState("");
  const [title, setTitle] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const formRef = useRef<HTMLDivElement>(null);

  /* Form entrance */
  useEffect(() => {
    if (showForm && formRef.current) {
      gsap.fromTo(
        formRef.current,
        { opacity: 0, y: 18, scale: 0.99 },
        { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: "power3.out" }
      );
    }
  }, [showForm]);

  const handleFileUpload = useCallback(async (file: File) => {
    setUploadingFile(true);
    setErrorMsg("");
    setSuccessMsg("");
    const token = sessionStorage.getItem("admin_token");
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch(`${API_BASE_URL}/admin/gallery/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        const errMsg = errData?.message || "Upload failed";
        throw new Error(errMsg);
      }
      const data = await res.json();
      setUrl(data.url);
      // Store the original filename to display in the UI
      setUploadedFilename(data.filename || file.name);
      
      const isVideo = file.type.startsWith("video/");
      setType(isVideo ? "video" : "image");
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Failed to upload the file. Please try again.";
      setErrorMsg(errMsg);
    } finally {
      setUploadingFile(false);
    }
  }, []);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) await handleFileUpload(e.dataTransfer.files[0]);
  }, [handleFileUpload]);

  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) await handleFileUpload(e.target.files[0]);
  }, [handleFileUpload]);

  const fetchGallery = useCallback(async () => {
    setLoading(true);
    const token = sessionStorage.getItem("admin_token");
    try {
      const res = await fetch(`${API_BASE_URL}/admin/gallery`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setImages(data.images || []);
      setVideos(data.videos || []);
    } catch {
      setErrorMsg("Failed to load gallery items.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      await Promise.resolve();
      if (active) fetchGallery();
    })();
    return () => { active = false; };
  }, [fetchGallery]);

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url || !title) return;
    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");
    const token = sessionStorage.getItem("admin_token");
    try {
      const res = await fetch(`${API_BASE_URL}/admin/gallery`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ type, url, title }),
      });
      if (!res.ok) throw new Error();
      setSuccessMsg("Media item added to the gallery successfully.");
      setShowForm(false);
      setUrl(""); setTitle(""); setType("image");
      fetchGallery();
    } catch {
      setErrorMsg("Failed to save the media item.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteItem = async (id: string, itemType: "image" | "video") => {
    if (!confirm("Delete this media item?")) return;
    const token = sessionStorage.getItem("admin_token");
    try {
      const res = await fetch(`${API_BASE_URL}/admin/gallery/${id}?type=${itemType}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      setSuccessMsg("Item deleted.");
      if (itemType === "video") setVideos((p) => p.filter((v) => v.id !== id));
      else setImages((p) => p.filter((i) => i.id !== id));
    } catch {
      setErrorMsg("Failed to delete the item.");
    }
  };

  const inputCls =
    "w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink-soft/50 outline-none focus:border-navy focus:ring-4 focus:ring-navy/5 transition duration-200";

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 gap-3">
        <Loader2 className="h-6 w-6 text-navy animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 font-sans text-ink">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] font-bold tracking-widest text-gold-deep uppercase">
            Media Archive
          </p>
          <h1 className="text-3xl font-serif font-semibold text-navy mt-1.5 leading-tight">
            Gallery
          </h1>
          <p className="mt-2 text-sm text-ink-soft">
            Upload photos & videos to your public gallery
          </p>
        </div>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 bg-navy hover:bg-navy-deep text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 shadow-sm shrink-0"
          >
            <Plus size={15} /> Add media
          </button>
        )}
      </div>

      {/* ── Alerts ── */}
      {successMsg && (
        <div className="flex items-center gap-3 p-4 rounded-xl border border-teal/20 bg-teal/5 text-sm text-teal font-medium">
          <CheckCircle2 size={16} className="shrink-0" />
          {successMsg}
        </div>
      )}
      {errorMsg && (
        <div className="flex items-center gap-3 p-4 rounded-xl border border-red-100 bg-red-50 text-sm text-red-600 font-medium">
          <X size={16} className="shrink-0" />
          {errorMsg}
        </div>
      )}

      {/* ── Upload Form ── */}
      {showForm ? (
        <div
          ref={formRef}
          className="bg-white border border-line rounded-2xl shadow-diffused overflow-hidden"
        >
          {/* Form header */}
          <div className="flex items-center gap-3 px-6 py-4 border-b border-line bg-paper-dim/60">
            <button
              type="button"
              onClick={() => { setShowForm(false); setUrl(""); setUploadedFilename(""); setType("image"); }}
              className="h-8 w-8 rounded-lg border border-line bg-white text-ink-soft hover:text-ink flex items-center justify-center transition-colors hover:bg-paper-dim"
            >
              <ArrowLeft size={14} />
            </button>
            <div>
              <h3 className="text-sm font-bold text-ink">Add new media</h3>
              <p className="text-[11px] text-ink-soft mt-0.5">Drag & drop or browse files from your device</p>
            </div>
          </div>

          <form onSubmit={handleCreateItem} className="p-6 space-y-6">

            {/* Title / Caption */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-ink-soft uppercase tracking-widest">
                Title / Caption
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Mid-day meal distribution drive…"
                className={inputCls}
              />
            </div>

            {/* Dropzone or Preview */}
            <div className="space-y-3">
              {url ? (
                <PreviewCard
                  url={url}
                  filename={uploadedFilename}
                  isVideo={type === "video"}
                  onRemove={() => { setUrl(""); setUploadedFilename(""); setType("image"); }}
                />
              ) : (
                <Dropzone
                  inputId="media-file"
                  accept="image/*,video/*"
                  label="Drop your photo or video here, or "
                  hint="JPG · PNG · WEBP · GIF · MP4 · WEBM · MOV"
                  icon={Upload}
                  uploadingFile={uploadingFile}
                  dragActive={dragActive}
                  onDrag={handleDrag}
                  onDrop={handleDrop}
                  onFileSelect={handleFileSelect}
                />
              )}
            </div>

            {/* Footer actions */}
            <div className="flex items-center justify-between pt-4 border-t border-line">
              <button
                type="button"
                onClick={() => { setShowForm(false); setUrl(""); setType("image"); }}
                className="text-sm text-ink-soft hover:text-ink font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !url || !title}
                className="inline-flex items-center gap-2 bg-navy hover:bg-navy-deep disabled:bg-line disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 shadow-sm disabled:translate-y-0 disabled:shadow-none"
              >
                {submitting ? <><Loader2 size={14} className="animate-spin" /> Saving…</> : "Publish to Gallery"}
              </button>
            </div>
          </form>
        </div>
      ) : (
        /* ── Gallery Grid ── */
        <div className="space-y-10">
          {/* Photos */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <ImageIcon size={15} className="text-navy" />
              <h3 className="text-sm font-bold text-ink">
                Photos
                <span className="ml-2 text-[11px] font-mono text-ink-soft">
                  ({images.length})
                </span>
              </h3>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5">
              {images.map((item) => (
                <div
                  key={item.id}
                  className="group bg-white border border-line rounded-2xl overflow-hidden shadow-diffused hover:border-navy/15 hover:-translate-y-0.5 transition-all duration-300"
                >
                  <div className="relative h-28 sm:h-36 md:h-44 overflow-hidden bg-paper-dim">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url}
                      alt={item.title || "Gallery photo"}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <button
                      onClick={() => handleDeleteItem(item.id, "image")}
                      className="absolute top-2.5 right-2.5 h-7 w-7 rounded-lg bg-white/90 backdrop-blur-sm border border-white/60 text-ink-soft hover:text-red-500 hover:bg-red-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-sm"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                  <div className="px-4 py-3">
                    <span className="inline-block text-[10px] font-bold font-mono text-navy uppercase tracking-widest bg-paper-dim px-2 py-0.5 rounded-md">
                      Photo
                    </span>
                    <p className="mt-2 text-[13px] font-semibold text-ink truncate">
                      {item.title || "Untitled"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-soft font-mono">
                      {new Date(item.createdAt).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                </div>
              ))}
              {images.length === 0 && (
                <div className="col-span-full flex flex-col items-center justify-center py-14 border-2 border-dashed border-line rounded-2xl bg-paper-dim/40 text-center">
                  <ImageIcon className="h-8 w-8 text-ink-soft/60 mb-3" />
                  <p className="text-sm text-ink-soft font-medium">No photos yet</p>
                  <p className="text-[12px] text-ink-soft/70 mt-1">Click &ldquo;Add media&rdquo; to upload your first photo</p>
                </div>
              )}
            </div>
          </section>

          {/* Videos */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <VideoIcon size={15} className="text-navy" />
              <h3 className="text-sm font-bold text-ink">
                Videos
                <span className="ml-2 text-[11px] font-mono text-ink-soft">
                  ({videos.length})
                </span>
              </h3>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5">
              {videos.map((item) => (
                <div
                  key={item.id}
                  className="group bg-white border border-line rounded-2xl overflow-hidden shadow-diffused hover:border-navy/15 hover:-translate-y-0.5 transition-all duration-300"
                >
                  <div className="relative h-28 sm:h-36 md:h-44 bg-navy-deep overflow-hidden">
                    {item.thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center bg-navy-deep">
                        <VideoIcon className="h-10 w-10 text-white/20" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                      <div className="h-10 w-10 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform duration-200">
                        <Play size={14} fill="#16213D" className="ml-0.5" />
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteItem(item.id, "video")}
                      className="absolute top-2.5 right-2.5 h-7 w-7 rounded-lg bg-white/90 backdrop-blur-sm border border-white/60 text-ink-soft hover:text-red-500 hover:bg-red-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-sm"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                  <div className="px-4 py-3">
                    <span className="inline-block text-[10px] font-bold font-mono text-navy uppercase tracking-widest bg-paper-dim px-2 py-0.5 rounded-md">
                      Video
                    </span>
                    <p className="mt-2 text-[13px] font-semibold text-ink truncate">
                      {item.title}
                    </p>
                    <a
                      href={item.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-[11px] text-navy hover:text-navy-deep font-medium transition-colors"
                    >
                      Watch <ExternalLink size={9} />
                    </a>
                  </div>
                </div>
              ))}
              {videos.length === 0 && (
                <div className="col-span-full flex flex-col items-center justify-center py-14 border-2 border-dashed border-line rounded-2xl bg-paper-dim/40 text-center">
                  <VideoIcon className="h-8 w-8 text-ink-soft/60 mb-3" />
                  <p className="text-sm text-ink-soft font-medium">No videos yet</p>
                  <p className="text-[12px] text-ink-soft/70 mt-1">Upload your first video to get started</p>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
