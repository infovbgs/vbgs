'use client';
import { API_BASE_URL } from "@/lib/api";


import React, { useState, useEffect, useRef } from 'react';
import NextImage from 'next/image';
import { X, Image as ImageIcon, Play, Film, Eye } from 'lucide-react';
import gsap from 'gsap';

interface GalleryItem {
  id: string;
  title: string;
  category: string;
  gradient?: string;
  url?: string;
  type?: 'image' | 'video';
  thumbnailUrl?: string | null;
}

const getYoutubeThumbnail = (url: string) => {
  try {
    const urlObj = new URL(url);
    let videoId = "";
    if (urlObj.hostname === "youtu.be") {
      videoId = urlObj.pathname.slice(1);
    } else {
      videoId = urlObj.searchParams.get("v") || "";
    }
    if (videoId) {
      return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
    }
  } catch { }
  return "";
};

const getYoutubeEmbedUrl = (url: string) => {
  try {
    const urlObj = new URL(url);
    let videoId = "";
    if (urlObj.hostname === "youtu.be") {
      videoId = urlObj.pathname.slice(1);
    } else {
      videoId = urlObj.searchParams.get("v") || "";
    }
    if (videoId) {
      return `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
    }
  } catch { }
  return url;
};

export default function GalleryPage() {
  const [activeCategory, setActiveCategory] = useState('all');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);
  const [list, setList] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const gridRef = useRef<HTMLDivElement>(null);
  const lightboxRef = useRef<HTMLDivElement>(null);
  const mediaContainerRef = useRef<HTMLDivElement>(null);

  const categories = [
    { key: 'all', name: 'All' },
    { key: 'image', name: 'Photos' },
    { key: 'video', name: 'Videos' },
  ];

  useEffect(() => {
    let activeEffect = true;
    const fetchGallery = async () => {
      await Promise.resolve();
      try {
        const res = await fetch(`${API_BASE_URL}/gallery`);
        if (res.ok) {
          const data = await res.json();
          const imgList = (data.images || []).map((img: { id: string; title: string | null; category?: { slug: string }; url: string }) => ({
            id: img.id,
            title: img.title || "Gallery Photo",
            category: img.category?.slug || "general",
            url: img.url,
            type: 'image',
          }));
          const vidList = (data.videos || []).map((vid: { id: string; title: string; youtubeUrl: string; thumbnailUrl: string | null }) => ({
            id: vid.id,
            title: vid.title,
            category: 'video',
            url: vid.youtubeUrl,
            type: 'video',
            thumbnailUrl: vid.thumbnailUrl,
            gradient: 'from-[#16213D] to-[#B4841F]',
          }));

          const combined = [...imgList, ...vidList];

          if (activeEffect) {
            setList(combined);
          }
        }
      } catch {
        // Network/API error — keep list empty
      } finally {
        if (activeEffect) setLoading(false);
      }
    };
    fetchGallery();
    return () => {
      activeEffect = false;
    };
  }, []);

  const filteredItems = activeCategory === 'all'
    ? list
    : list.filter(item => item.type === activeCategory);

  // Grid fade-reveal animation on category toggle
  useEffect(() => {
    if (gridRef.current) {
      const itemsElements = gridRef.current.children;
      gsap.fromTo(
        itemsElements,
        { opacity: 0, y: 12, scale: 0.98 },
        { opacity: 1, y: 0, scale: 1, duration: 0.45, stagger: 0.08, ease: 'power2.out' }
      );
    }
  }, [activeCategory, list]);

  // Lightbox Entrance GSAP Animation
  useEffect(() => {
    if (lightboxItem && lightboxRef.current && mediaContainerRef.current) {
      gsap.fromTo(lightboxRef.current, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "power2.out" });
      gsap.fromTo(mediaContainerRef.current, { scale: 0.88, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: "back.out(1.4)" });
    }
  }, [lightboxItem]);

  const closeLightbox = () => {
    if (lightboxRef.current && mediaContainerRef.current) {
      gsap.to(mediaContainerRef.current, { scale: 0.95, opacity: 0, duration: 0.2, ease: "power2.in" });
      gsap.to(lightboxRef.current, {
        opacity: 0,
        duration: 0.2,
        ease: "power2.in",
        onComplete: () => setLightboxItem(null)
      });
    } else {
      setLightboxItem(null);
    }
  };

  // Close Lightbox on ESC
  useEffect(() => {
    if (!lightboxItem) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxItem]);

  return (
    <div className="bg-paper min-h-screen py-16 md:py-24">
      <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-6 lg:px-8 space-y-12">
        {/* Header */}
        <div className="max-w-2xl space-y-3">
          <p className="font-mono text-xs font-bold tracking-wider text-gold-deep uppercase">
            Visual Transparency
          </p>
          <h1 className="text-4xl font-serif font-semibold text-navy leading-tight">
            Our Gallery of Hope
          </h1>
          <p className="text-sm md:text-base text-ink-soft leading-relaxed">
            Real moments from Varanasi learning centers, healthcare programs, and nutritional distribution drives. Transparency is visual.
          </p>
        </div>

        {/* Filter categories */}
        <div className="flex flex-wrap gap-2 border-b border-line pb-6">
          {categories.map((cat) => (
            <button
              key={cat.key}
              onClick={() => setActiveCategory(cat.key)}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all duration-200 border uppercase tracking-wider ${activeCategory === cat.key
                  ? 'bg-navy border-navy text-white shadow-sm'
                  : 'bg-white border-line text-ink-soft hover:text-navy hover:border-navy/40'
                }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Photo grid */}
        {loading ? (
          <p className="text-center py-16 text-ink-soft text-sm">Loading gallery…</p>
        ) : filteredItems.length === 0 ? (
          <p className="text-center py-16 text-ink-soft text-sm">No gallery items yet.</p>
        ) : (
          <div ref={gridRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                onClick={() => setLightboxItem(item)}
                className="bg-white border border-line rounded-3xl p-3 shadow-diffused hover:shadow-md hover:-translate-y-1 transition-all duration-300 cursor-pointer group flex flex-col justify-between"
              >
                {/* Media Thumbnail Frame */}
                <div className="h-[240px] rounded-2xl bg-paper-dim relative flex items-center justify-center overflow-hidden border border-paper-dim">
                  {item.type === 'video' ? (
                    <>
                      <NextImage
                        src={item.thumbnailUrl || getYoutubeThumbnail(item.url || '') || "https://images.unsplash.com/photo-1576091160550-2173dba999ef?q=80&w=1400"}
                        alt={item.title}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover group-hover:scale-103 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-black/20 flex items-center justify-center group-hover:bg-black/30 transition-colors">
                        <div className="h-12 w-12 rounded-full bg-white/95 backdrop-blur-xs text-navy flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform duration-300">
                          <Play className="w-5 h-5 fill-navy text-navy ml-0.5" />
                        </div>
                      </div>
                    </>
                  ) : item.url ? (
                    <>
                      <NextImage
                        src={item.url}
                        alt={item.title}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover group-hover:scale-103 transition-transform duration-500"
                      />
                      {/* Hover Zoom hint */}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
                        <div className="h-10 w-10 rounded-full bg-white/90 backdrop-blur-xs text-navy flex items-center justify-center shadow-md">
                          <Eye size={16} />
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className={`absolute inset-0 bg-linear-to-br ${item.gradient || 'from-[#16213D] to-[#D9A02D]'} opacity-90`} />
                  )}

                  {!item.url && item.type !== 'video' && (
                    <ImageIcon className="h-10 w-10 text-white/50 group-hover:scale-110 transition-transform duration-300 relative z-10" />
                  )}
                </div>

                {/* Info footer */}
                <div className="p-4 pt-5">
                  <div className="flex items-center gap-2">
                    {item.type === 'video' ? (
                      <Film size={11} className="text-gold-deep" />
                    ) : (
                      <ImageIcon size={11} className="text-gold-deep" />
                    )}
                    <span className="font-mono text-[10px] font-bold text-gold-deep uppercase tracking-wider">
                      {item.category}
                    </span>
                  </div>
                  <h4 className="text-sm font-serif font-bold text-navy mt-2 leading-tight">
                    {item.title}
                  </h4>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Lightbox Modal */}
        {lightboxItem && (
          <div
            ref={lightboxRef}
            className="fixed inset-0 z-9999 flex flex-col items-center justify-center p-4"
            style={{ backgroundColor: "rgba(14, 23, 41, 0.9)", backdropFilter: "blur(12px)" }}
            onClick={closeLightbox}
          >
            {/* Close Button */}
            <button
              onClick={closeLightbox}
              className="absolute top-6 right-6 text-white/70 hover:text-white h-10 w-10 bg-white/10 hover:bg-white/20 border border-white/10 rounded-full flex items-center justify-center transition-all focus:outline-none"
            >
              <X className="h-5 w-5" />
            </button>

            <div
              ref={mediaContainerRef}
              className="max-w-4xl w-full text-center space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Media Content Box */}
              <div className="h-[340px] md:h-[500px] rounded-3xl bg-black/40 overflow-hidden shadow-[0_32px_80px_rgba(0,0,0,0.6)] flex items-center justify-center relative border border-white/10">
                {lightboxItem.type === 'video' ? (
                  (lightboxItem.url || '').includes('youtube.com') || (lightboxItem.url || '').includes('youtu.be') ? (
                    <iframe
                      className="w-full h-full"
                      src={getYoutubeEmbedUrl(lightboxItem.url || '')}
                      title={lightboxItem.title}
                      frameBorder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <video
                      src={lightboxItem.url}
                      controls
                      autoPlay
                      className="w-full h-full object-contain"
                    />
                  )
                ) : lightboxItem.url ? (
                  <NextImage
                    src={lightboxItem.url}
                    alt={lightboxItem.title}
                    fill
                    sizes="(max-width: 1200px) 100vw, 80vw"
                    className="object-contain"
                  />
                ) : (
                  <div className={`absolute inset-0 bg-linear-to-br ${lightboxItem.gradient || 'from-[#16213D] to-[#D9A02D]'} opacity-90 flex items-center justify-center`}>
                    <ImageIcon className="h-20 w-20 text-white/30" />
                  </div>
                )}
              </div>

              {/* Captions */}
              <div className="text-white pt-2">
                <span className="font-mono text-xs text-gold-deep font-bold uppercase tracking-wider">
                  {lightboxItem.category}
                </span>
                <h3 className="text-lg md:text-xl font-serif mt-1 font-semibold">
                  {lightboxItem.title}
                </h3>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
