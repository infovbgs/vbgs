"use client";
import { API_BASE_URL } from "@/lib/api";


import React, { useState } from "react";
import { Mail, Phone, Send, CheckCircle2 } from "lucide-react";

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch(`${API_BASE_URL}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        throw new Error("We couldn't send that. Please try again in a moment.");
      }

      setSuccess(true);
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClasses =
    "w-full rounded-xl border border-line bg-paper/50 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/60 transition focus:outline-none focus:border-navy focus:ring-2 focus:ring-navy/10";

  const ways = [
    {
      icon: Mail,
      label: "Email",
      description: "vbgssupport@gmail.com — we reply within 4-5hrs.",
    },
    {
      icon: Phone,
      label: "Phone",
      description: "+91 98481 86496 — Monday to Sunday, 9am to 6pm.",
    },
  ];

  return (
    <div className="bg-paper min-h-screen">
      {/* Hero */}
      <section className="pt-16 sm:pt-20 pb-14">
        <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-teal">
                Get In Touch
              </p>
              <h1 className="mt-4 text-4xl sm:text-5xl font-serif font-bold text-navy leading-[1.15]">
                We&apos;re always <em className="italic">here</em> to listen.
              </h1>
            </div>
            <p className="max-w-xs text-[15px] text-ink-soft leading-relaxed lg:pt-3">
              No call centre, no auto-reply. If you write in, a real person
              on our team reads it and writes back.
            </p>
          </div>
        </div>
      </section>

      <div className="border-t border-line" />

      {/* Ways to reach us */}
      <section className="py-14">
        <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <h2 className="text-2xl font-serif font-semibold text-navy">
              Ways to reach us
            </h2>
            <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-8">
              {ways.map((item) => (
                <div key={item.label}>
                  <item.icon className="h-5 w-5 text-teal" strokeWidth={1.75} />
                  <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-navy">
                    {item.label}
                  </p>
                  <p className="mt-2 text-sm text-ink-soft leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Message form */}
      <div className="py-10 sm:py-12">
        <div className="mx-auto max-w-5xl px-6 lg:px-8">
          {/* Form card */}
          <div className="grid grid-cols-1 md:grid-cols-5 rounded-2xl overflow-hidden border border-line shadow-diffused">
            {/* Left: promo panel */}
            <div className="md:col-span-2 bg-navy text-white p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-gold">
                  Say hello
                </p>
                <h3 className="mt-4 text-3xl sm:text-4xl font-serif font-bold leading-tight">
                  Let&apos;s start a <em className="italic">conversation.</em>
                </h3>
                <p className="mt-4 text-[14px] text-white/70 leading-relaxed">
                  Whatever you&apos;re writing about — a question, an idea, or
                  just a hello — we&apos;d genuinely like to hear it.
                </p>
              </div>

              <div className="mt-10 flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-teal border-2 border-navy flex items-center justify-center text-[11px] font-semibold text-white shrink-0">
                  4hr
                </div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
                  Average reply time
                </p>
              </div>
            </div>

            {/* Right: form */}
            <div className="md:col-span-3 bg-white p-5 sm:p-7">
              {success ? (
                <div className="space-y-4 py-6">
                  <CheckCircle2 className="h-10 w-10 text-teal" strokeWidth={1.5} />
                  <h3 className="text-xl font-serif font-semibold text-navy">
                    Thanks for writing in
                  </h3>
                  <p className="text-sm text-ink-soft leading-relaxed max-w-sm">
                    We&apos;ve got your message. Someone from our team will
                    reply to your email within one business day.
                  </p>
                  <button
                    onClick={() => setSuccess(false)}
                    className="text-sm font-semibold text-navy underline decoration-line hover:decoration-navy"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <h3 className="text-lg font-serif font-semibold text-navy">
                      Send us a message
                    </h3>
                    <p className="text-[13px] text-ink-soft mt-1">
                      Fill in the details below and we&apos;ll get back to you soon.
                    </p>
                  </div>

                  {errorMsg && (
                    <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-3 rounded-xl">
                      {errorMsg}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-navy">
                        Your name
                      </label>
                      <input
                        type="text"
                        name="name"
                        required
                        value={formData.name}
                        onChange={handleChange}
                        placeholder="Meera Sen"
                        className={inputClasses}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-navy">
                        Email address
                      </label>
                      <input
                        type="email"
                        name="email"
                        required
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="meera@example.com"
                        className={inputClasses}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-navy">
                      Subject
                    </label>
                    <input
                      type="text"
                      name="subject"
                      value={formData.subject}
                      onChange={handleChange}
                      placeholder="What's this about?"
                      className={inputClasses}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-navy">
                      Message
                    </label>
                    <textarea
                      name="message"
                      rows={4}
                      required
                      value={formData.message}
                      onChange={handleChange}
                      placeholder="Write your message here..."
                      className={`${inputClasses} resize-none`}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-2 bg-navy hover:bg-navy-deep text-white px-6 py-3 rounded-xl font-semibold text-sm transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-60 disabled:hover:translate-y-0"
                  >
                    <Send className="h-4 w-4" />
                    {loading ? "Sending..." : "Send message"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
