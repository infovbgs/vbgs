"use client";
import { API_BASE_URL } from "@/lib/api";


import React, { useEffect, useState, useRef } from "react";
import {
  Plus,
  Trash2,
  Edit2,
  Heart,
  CheckCircle2,
  X,
  ArrowLeft,
  MapPin,
  Users as UsersIcon,
  Award,
  HelpCircle,
  Home as HomeIcon,
  GraduationCap,
  Loader2,
  Leaf,
  PawPrint,
} from "lucide-react";
import { gsap } from "gsap";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatCurrency } from "@/lib/api";

interface Project {
  id: string;
  title: string;
  slug: string;
  description: string;
  goalAmount: number;
  collectedAmount: number;
  status: string;
  category: string;
  location: string;
  supporters: number;
  images?: { id: string; url: string; isCover: boolean }[];
}

export default function AdminProjectsPanel() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [goalAmount, setGoalAmount] = useState<number>(0);
  const [collectedAmount, setCollectedAmount] = useState<number>(0);
  const [category, setCategory] = useState("education");
  const [location, setLocation] = useState("India");
  const [supporters, setSupporters] = useState<number>(0);
  const [status, setStatus] = useState("ACTIVE");
  const [submitting, setSubmitting] = useState(false);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);

  const formRef = useRef<HTMLDivElement>(null);

  // Form entrance animation
  useEffect(() => {
    if (showForm && formRef.current) {
      gsap.fromTo(
        formRef.current,
        { opacity: 0, y: 18, scale: 0.99 },
        { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: "power3.out" }
      );
    }
  }, [showForm]);

  const fetchProjects = async () => {
    setLoading(true);
    setErrorMsg("");
    const token = sessionStorage.getItem("admin_token");

    try {
      const res = await fetch(`${API_BASE_URL}/admin/projects`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error("Failed to load projects.");
      }

      const data = await res.json();
      setProjects(data);
    } catch {
      setErrorMsg("Failed to retrieve campaigns from the database.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) {
        fetchProjects();
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || goalAmount <= 0) {
      setErrorMsg("Please enter a valid title, description, and goal amount.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");
    const token = sessionStorage.getItem("admin_token");

    const payload = {
      title,
      description,
      goalAmount: Number(goalAmount),
      collectedAmount: Number(collectedAmount),
      category,
      location,
      supporters: Number(supporters),
      status,
      imageUrls,
    };

    try {
      const url = editingId
        ? `${API_BASE_URL}/admin/projects/${editingId}`
        : `${API_BASE_URL}/admin/projects`;
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error("Failed to save project.");
      }

      setSuccessMsg(
        editingId
          ? "Campaign updated successfully!"
          : "New campaign added successfully!"
      );
      setShowForm(false);
      resetForm();
      fetchProjects();
    } catch {
      setErrorMsg("Failed to save the project on the server.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClick = (proj: Project) => {
    setEditingId(proj.id);
    setTitle(proj.title);
    setDescription(proj.description);
    setGoalAmount(proj.goalAmount);
    setCollectedAmount(proj.collectedAmount);
    setCategory(proj.category);
    setLocation(proj.location);
    setSupporters(proj.supporters);
    setStatus(proj.status);
    setImageUrls(proj.images ? proj.images.map((img) => img.url) : []);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this campaign?")) return;

    setErrorMsg("");
    setSuccessMsg("");
    const token = sessionStorage.getItem("admin_token");

    try {
      const res = await fetch(`${API_BASE_URL}/admin/projects/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error("Failed to delete.");
      }

      setSuccessMsg("Campaign deleted successfully.");
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch {
      setErrorMsg("Failed to delete the campaign from the database.");
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("File size exceeds 5MB limit");
      return;
    }

    setUploadingImage(true);
    setErrorMsg("");
    const token = sessionStorage.getItem("admin_token");

    const data = new FormData();
    data.append("file", file);

    try {
      const res = await fetch(`${API_BASE_URL}/admin/projects/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: data,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        const errMsg = errData?.message || "Upload failed";
        throw new Error(errMsg);
      }

      const resData = await res.json();
      setImageUrls((prev) => [...prev, resData.url]);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Failed to upload campaign photo.";
      setErrorMsg(errMsg);
    } finally {
      setUploadingImage(false);
      // Reset input element value to allow same file uploading
      e.target.value = "";
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setGoalAmount(0);
    setCollectedAmount(0);
    setCategory("education");
    setLocation("India");
    setSupporters(0);
    setStatus("ACTIVE");
    setImageUrls([]);
  };

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case "education":
        return <GraduationCap size={16} className="text-navy" />;
      case "medical":
        return <Heart size={16} className="text-teal" />;
      case "food":
        return <HomeIcon size={16} className="text-gold-deep" />;
      case "empowerment":
        return <Award size={16} className="text-navy" />;
      case "environment":
        return <Leaf size={16} className="text-teal" />;
      case "animal":
        return <PawPrint size={16} className="text-teal" />;
      case "eldercare":
        return <UsersIcon size={16} className="text-teal" />;
      default:
        return <HelpCircle size={16} className="text-ink-soft" />;
    }
  };


  const inputCls =
    "w-full px-4 py-2.5 bg-paper-dim/40 border border-line rounded-xl text-ink text-sm focus:outline-none focus:border-navy focus:ring-4 focus:ring-navy/5 focus:bg-white transition-all";

  return (
    <div className="space-y-8 font-sans text-ink">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] font-bold tracking-widest text-gold-deep uppercase">
            Fundraising
          </p>
          <h1 className="text-3xl font-serif font-semibold text-navy mt-1.5 tracking-tight">
            Manage Outreach Campaigns
          </h1>
          <p className="mt-2 text-xs text-ink-soft">
            Define fundraising goals, tracking locations, and progress metrics.
          </p>
        </div>
        {!showForm && (
          <button
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="inline-flex items-center gap-2 bg-navy hover:bg-navy-deep text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 shadow-sm shrink-0"
          >
            <Plus size={15} /> Add Campaign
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

      {/* ── Form Section ── */}
      {showForm ? (
        <div
          ref={formRef}
          className="bg-white border border-line rounded-2xl shadow-diffused overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center gap-3 px-6 py-4 border-b border-line bg-paper-dim/60">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                resetForm();
              }}
              className="h-8 w-8 rounded-lg border border-line bg-white text-ink-soft hover:text-ink flex items-center justify-center transition-colors hover:bg-paper-dim"
            >
              <ArrowLeft size={14} />
            </button>
            <span className="text-sm font-bold text-ink uppercase tracking-wider font-mono">
              {editingId ? "Edit Outreach Campaign" : "Define New Outreach Campaign"}
            </span>
          </div>

          {/* Form fields */}
          <form onSubmit={handleCreateOrUpdate} className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Title */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-ink-soft uppercase tracking-widest">
                  Campaign Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Tribal School Supplies & Uniforms"
                  className={inputCls}
                />
              </div>

              {/* Category */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-ink-soft uppercase tracking-widest">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={inputCls}
                >
                  <option value="education">Education</option>
                  <option value="medical">Medical Aid</option>
                  <option value="food">Food Security</option>
                  <option value="empowerment">Women &apos; s Empowerment</option>
                  <option value="environment">Environment</option>
                  <option value="animal">Animal Welfare</option>
                  <option value="eldercare">Elder Care</option>
                </select>
              </div>

              {/* Location */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-ink-soft uppercase tracking-widest">
                  Location / State
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Madhya Pradesh"
                  className={inputCls}
                />
              </div>

              {/* Status */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-ink-soft uppercase tracking-widest">
                  Campaign Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className={inputCls}
                >
                  <option value="ACTIVE">Active (Accepting Donations)</option>
                  <option value="COMPLETED">Completed (Goal Met)</option>
                  <option value="ARCHIVED">Archived / Hidden</option>
                </select>
              </div>

              {/* Goal Amount */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-ink-soft uppercase tracking-widest">
                  Goal Amount (INR)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={goalAmount || ""}
                  onChange={(e) => setGoalAmount(Number(e.target.value))}
                  placeholder="e.g. 1500000"
                  className={inputCls}
                />
              </div>

              {/* Collected Amount */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-ink-soft uppercase tracking-widest">
                  Raised / Collected Amount (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={collectedAmount}
                  onChange={(e) => setCollectedAmount(Number(e.target.value))}
                  placeholder="e.g. 1250000"
                  className={inputCls}
                />
              </div>

              {/* Supporters count */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-ink-soft uppercase tracking-widest">
                  Supporters Count
                </label>
                <input
                  type="number"
                  min={0}
                  value={supporters}
                  onChange={(e) => setSupporters(Number(e.target.value))}
                  placeholder="e.g. 382"
                  className={inputCls}
                />
              </div>
            </div>

            {/* Campaign Images */}
            <div className="space-y-3 pt-2">
              <label className="block text-[11px] font-bold text-ink-soft uppercase tracking-widest">
                Campaign Images / Media Gallery
              </label>

              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={uploadingImage}
                  className="flex-1 text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-[10px] file:font-semibold file:bg-navy/10 file:text-navy hover:file:bg-navy/15 cursor-pointer"
                />
                {uploadingImage && (
                  <span className="text-xs text-ink-soft flex items-center gap-1.5 shrink-0">
                    <Loader2 size={12} className="animate-spin" /> Uploading image...
                  </span>
                )}
              </div>

              {imageUrls.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
                  {imageUrls.map((url, index) => (
                    <div
                      key={url}
                      className="relative group rounded-xl overflow-hidden border border-line aspect-video bg-paper-dim"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`Campaign upload ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-navy/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            // Move selected to cover position (index 0)
                            setImageUrls((prev) => {
                              const list = [...prev];
                              const [item] = list.splice(index, 1);
                              list.unshift(item);
                              return list;
                            });
                          }}
                          className="bg-white/90 hover:bg-white text-navy font-mono text-[9px] font-bold px-2 py-1 rounded"
                        >
                          {index === 0 ? "★ Cover" : "Make Cover"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setImageUrls((prev) => prev.filter((_, i) => i !== index));
                          }}
                          className="bg-red-600 hover:bg-red-700 text-white p-1.5 rounded"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                      {index === 0 && (
                        <span className="absolute top-1 left-1 bg-gold text-navy text-[8px] font-bold px-1.5 py-0.5 rounded shadow">
                          Cover
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-ink-soft uppercase tracking-widest">
                Campaign Description
              </label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the goals, execution model, and target demographics..."
                className={`${inputCls} resize-none`}
              />
            </div>

            {/* Buttons */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-line">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                className="px-4 py-2.5 rounded-xl border border-line text-ink-soft hover:text-ink text-xs font-semibold hover:bg-paper-dim transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 bg-navy hover:bg-navy-deep text-white px-5 py-2.5 rounded-xl text-xs font-semibold hover:-translate-y-0.5 transition-all disabled:opacity-50 shadow-sm"
              >
                {submitting && <Loader2 size={13} className="animate-spin" />}
                {editingId ? "Update Campaign" : "Publish Campaign"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* ── Campaigns Listing ── */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Loader2 className="h-6 w-6 text-navy animate-spin" />
          <span className="font-mono text-[11px] font-bold text-ink-soft uppercase tracking-widest">
            Retrieving campaigns...
          </span>
        </div>
      ) : projects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {projects.map((proj) => {
            const pct = Math.min(100, Math.round((proj.collectedAmount / proj.goalAmount) * 100));
            return (
              <div
                key={proj.id}
                className="bg-white border border-line rounded-2xl p-6 shadow-diffused hover:border-navy/15 hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  {/* Campaign Image Cover */}
                  {proj.images && proj.images.length > 0 && (
                    <div className="w-full h-40 rounded-xl overflow-hidden mb-4 border border-line">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={proj.images.find((img) => img.isCover)?.url || proj.images[0].url}
                        alt={proj.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  {/* Category & Status */}
                  <div className="flex items-center justify-between mb-4">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider font-mono px-2.5 py-1 bg-paper-dim rounded-lg text-ink-soft">
                      {getCategoryIcon(proj.category)}
                      {proj.category}
                    </span>
                    <StatusBadge
                      tone={
                        proj.status === "ACTIVE"
                          ? "success"
                          : proj.status === "COMPLETED"
                          ? "warning"
                          : "neutral"
                      }
                    >
                      {proj.status}
                    </StatusBadge>
                  </div>

                  <h3 className="text-base font-serif font-bold text-ink leading-snug">
                    {proj.title}
                  </h3>
                  <p className="mt-2 text-xs text-ink-soft line-clamp-3 leading-relaxed">
                    {proj.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-ink-soft font-mono">
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={11} className="text-ink-soft" /> {proj.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <UsersIcon size={11} className="text-ink-soft" /> {proj.supporters} supporters
                    </span>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-line">
                  {/* Progress info */}
                  <div className="flex items-center justify-between text-[11px] font-mono text-ink-soft mb-1.5">
                    <span className="font-bold text-ink">
                      {formatCurrency(proj.collectedAmount)} raised
                    </span>
                    <span>Goal: {formatCurrency(proj.goalAmount)}</span>
                  </div>

                  {/* Progress bar */}
                  <div className="h-1.5 w-full bg-paper-dim rounded-full overflow-hidden mb-2">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        proj.status === "COMPLETED" ? "bg-gold" : "bg-navy"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-ink-soft font-mono uppercase font-bold">
                      {pct}% funded
                    </span>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleEditClick(proj)}
                        className="h-8 w-8 rounded-lg border border-line hover:border-navy/20 hover:bg-paper-dim hover:text-navy text-ink-soft flex items-center justify-center transition-all"
                        title="Edit Campaign"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => handleDelete(proj.id)}
                        className="h-8 w-8 rounded-lg border border-line hover:border-red-200 hover:bg-red-50 hover:text-red-600 text-ink-soft flex items-center justify-center transition-all"
                        title="Delete Campaign"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-20 border border-dashed border-line rounded-2xl bg-white space-y-4">
          <p className="text-ink-soft text-sm">No outreach campaigns defined yet.</p>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-1.5 bg-navy hover:bg-navy-deep text-white px-4 py-2 rounded-xl text-xs font-semibold transition-all hover:-translate-y-0.5 shadow-sm"
          >
            Create Your First Campaign
          </button>
        </div>
      )}
    </div>
  );
}
