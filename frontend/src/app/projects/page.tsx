"use client";
import { API_BASE_URL } from "@/lib/api";


import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Progress } from "@/components/ui/Progress";
import { Heart, Home, GraduationCap, User, HelpCircle, Check, Share2, Loader2, Leaf, PawPrint, Users } from "lucide-react";
import { motion } from "framer-motion";
import { formatCurrency } from "@/lib/api";

interface Project {
  id: string;
  title: string;
  category: string;
  description: string;
  goal: number;
  collected: number;
  location: string;
  supporters: number;
}

function ProjectsContent() {
  const [activeCategory, setActiveCategory] = useState("all");
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get("category");

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active && categoryParam) {
        setActiveCategory(categoryParam);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [categoryParam]);

  const categories = [
    { key: "all", name: "All Projects" },
    { key: "education", name: "Education" },
    { key: "medical", name: "Medical Aid" },
    { key: "food", name: "Food Security" },
    { key: "empowerment", name: "Women's Empowerment" },
    { key: "environment", name: "Environment" },
    { key: "animal", name: "Animal Welfare" },
    { key: "eldercare", name: "Elder Care" },
  ];

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchWithQuery() {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE_URL}/projects/search`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ category: activeCategory }),
        });

        if (res.ok) {
          const data = await res.json();
          setProjects(data);
        } else {
          setProjects([]);
        }
      } catch {
        setProjects([]);
      } finally {
        setLoading(false);
      }
    }
    fetchWithQuery();
  }, [activeCategory]);


  const handleShare = async (project: Project) => {
    const shareUrl = `${window.location.origin}/projects?highlight=${project.id}`;
    const shareData = {
      title: project.title,
      text: project.description,
      url: shareUrl,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // User cancelled the share sheet — fall through to clipboard copy
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(project.id);
      setTimeout(() => setCopiedId((current) => (current === project.id ? null : current)), 2000);
    } catch {
      alert("Unable to copy link. Please copy it manually from the address bar.");
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "education":
        return <GraduationCap className="h-5 w-5 text-teal" />;
      case "medical":
        return <Heart className="h-5 w-5 text-teal" />;
      case "food":
        return <Home className="h-5 w-5 text-teal" />;
      case "empowerment":
        return <User className="h-5 w-5 text-teal" />;
      case "environment":
        return <Leaf className="h-5 w-5 text-teal" />;
      case "animal":
        return <PawPrint className="h-5 w-5 text-teal" />;
      case "eldercare":
        return <Users className="h-5 w-5 text-teal" />;
      default:
        return <HelpCircle className="h-5 w-5 text-teal" />;
    }
  };

  return (
    <div className="bg-paper min-h-screen py-16">
      <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-6 lg:px-8 space-y-12">
        {/* Header */}
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold tracking-wider text-gold-deep uppercase">
            Ground-Level Initiatives
          </p>
          <h1 className="text-4xl font-serif font-semibold text-navy mt-3 leading-tight">
            Our Active Projects
          </h1>
          <p className="mt-4 text-base text-ink-soft">
            Explore active campaigns, track their collections against goals, and
            fund initiatives directly. We post verification updates on every
            completed goal.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 border-b border-line pb-6">
          {categories.map((cat) => (
            <button
              key={cat.key}
              onClick={() => setActiveCategory(cat.key)}
              className={`px-4 py-2 text-xs font-semibold rounded-xl transition-colors border ${activeCategory === cat.key
                ? "bg-navy border-navy text-white"
                : "bg-white border-line text-ink hover:bg-[#FBFAF5]"
                }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Project Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="bg-white border border-line rounded-2xl p-8 h-[380px] animate-pulse space-y-6"
              >
                <div className="h-4 bg-paper-dim rounded w-1/4"></div>
                <div className="h-6 bg-paper-dim rounded w-3/4"></div>
                <div className="h-20 bg-paper-dim rounded"></div>
              </div>
            ))}
          </div>
        ) : projects.length > 0 ? (
          <motion.div layout className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {projects.map((project) => {
              const percentage = (project.collected / project.goal) * 100;
              return (
                <motion.div
                  layout
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.3 }}
                  key={project.id}
                  className="bg-white border border-line rounded-2xl overflow-hidden flex flex-col justify-between shadow-diffused hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 p-8"
                >
                  <div className="space-y-4">
                    {/* Meta tags */}
                    <div className="flex justify-between items-center text-xs">
                      <span className="flex items-center gap-1.5 font-semibold text-teal uppercase font-mono">
                        {getCategoryIcon(project.category)}
                        {project.category}
                      </span>
                      <span className="font-mono text-ink-soft bg-paper-dim px-2.5 py-1 rounded-[2px]">
                        {project.location}
                      </span>
                    </div>

                    <h3 className="text-xl font-serif font-semibold text-navy leading-snug">
                      {project.title}
                    </h3>
                    <p className="text-[14.5px] leading-relaxed text-ink-soft wrap-break-word">
                      {project.description}
                    </p>
                  </div>

                  <div className="mt-8 space-y-4 pt-6 border-t border-line">
                    {/* Progress section */}
                    <div>
                      <div className="flex justify-between font-mono text-xs mb-2 text-ink font-semibold">
                        <span>{formatCurrency(project.collected)} raised</span>
                        <span>Goal: {formatCurrency(project.goal)}</span>
                      </div>

                      <Progress
                        value={percentage}
                        className="h-2 bg-paper-dim"
                      />

                      <div className="flex justify-between text-xs text-ink-soft mt-2">
                        <span>{Math.round(percentage)}% Raised</span>
                        <span>
                          {formatCurrency(project.goal - project.collected)}{" "}
                          remaining · {project.supporters} supporters
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-4 pt-2">
                      <Link
                        href={`/donate?project=${project.id}`}
                        className="bg-navy hover:bg-navy-deep text-white px-5 py-3 rounded-xl font-semibold text-xs shadow-diffused transition-transform hover:-translate-y-0.5"
                      >
                        Donate to Cause
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleShare(project)}
                        className="border border-line hover:border-ink text-navy px-5 py-3 rounded-xl font-semibold text-xs transition-colors flex items-center gap-1.5"
                      >
                        {copiedId === project.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-teal" />
                            Link Copied
                          </>
                        ) : (
                          <>
                            <Share2 className="h-3.5 w-3.5" />
                            Share Details
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        ) : (
          <div className="text-center py-12 text-ink-soft text-sm">
            No projects found matching the filter criteria.
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-paper flex items-center justify-center gap-3">
          <Loader2 className="h-6 w-6 text-navy animate-spin" />
          <span className="font-mono text-xs font-bold text-ink-soft uppercase tracking-widest">
            Loading Projects...
          </span>
        </div>
      }
    >
      <ProjectsContent />
    </Suspense>
  );
}
