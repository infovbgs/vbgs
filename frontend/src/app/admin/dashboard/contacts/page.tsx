"use client";
import { API_BASE_URL } from "@/lib/api";


import React, { useEffect, useState } from "react";
import { Mail, MailOpen, Trash2, Reply, X, Send, CheckCircle2 } from "lucide-react";

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  repliedAt: string | null;
  replyMessage: string | null;
}

export default function AdminContactsPanel() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [replyTarget, setReplyTarget] = useState<ContactMessage | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [replyError, setReplyError] = useState("");

  const fetchContacts = async () => {
    setLoading(true);
    setErrorMsg("");
    const token = sessionStorage.getItem("admin_token");

    try {
      const res = await fetch(`${API_BASE_URL}/admin/contacts`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error("Failed to load inquiry logs.");
      }

      const data = await res.json();
      setMessages(data);
    } catch {
      setErrorMsg("Failed to retrieve user inquiries from the server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) {
        fetchContacts();
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleToggleRead = async (id: string, currentRead: boolean) => {
    const token = sessionStorage.getItem("admin_token");
    try {
      const res = await fetch(`${API_BASE_URL}/admin/contacts/${id}/read`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isRead: !currentRead }),
      });
      if (!res.ok) throw new Error();
      setMessages((prev) =>
        prev.map((msg) => (msg.id === id ? { ...msg, isRead: !currentRead } : msg))
      );
    } catch {
      setErrorMsg("Failed to update message status.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this message log?")) return;
    const token = sessionStorage.getItem("admin_token");
    try {
      const res = await fetch(`${API_BASE_URL}/admin/contacts/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      setMessages((prev) => prev.filter((msg) => msg.id !== id));
    } catch {
      setErrorMsg("Failed to delete the inquiry record.");
    }
  };

  const openReply = (msg: ContactMessage) => {
    setReplyTarget(msg);
    setReplyText("");
    setReplyError("");
  };

  const closeReply = () => {
    if (sendingReply) return;
    setReplyTarget(null);
    setReplyText("");
    setReplyError("");
  };

  const handleSendReply = async () => {
    if (!replyTarget || !replyText.trim()) return;
    setSendingReply(true);
    setReplyError("");
    const token = sessionStorage.getItem("admin_token");
    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/contacts/${replyTarget.id}/reply`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ message: replyText.trim() }),
        },
      );
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setMessages((prev) =>
        prev.map((msg) => (msg.id === updated.id ? { ...msg, ...updated } : msg)),
      );
      setReplyTarget(null);
      setReplyText("");
    } catch {
      setReplyError("Failed to send reply. Please check SMTP configuration and try again.");
    } finally {
      setSendingReply(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center">
        <p className="font-mono text-xs text-ink-soft uppercase tracking-wider animate-pulse">
          Loading contact inquiries...
        </p>
      </div>
    );
  }

  const unreadCount = messages.filter((m) => !m.isRead).length;

  return (
    <div className="space-y-8 font-sans text-ink">
      {/* Title */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] font-bold tracking-widest text-gold-deep uppercase">
            Communications
          </p>
          <h1 className="text-3xl font-serif font-semibold text-navy mt-1.5 leading-tight">
            Inquiries Inbox
          </h1>
          <p className="mt-2 text-xs text-ink-soft max-w-xl">
            Coordinate and review messages submitted via our public contact form.
          </p>
        </div>
        <div className="flex gap-2">
          {unreadCount > 0 && (
            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold text-teal bg-teal/10 border border-teal/20 px-3 py-1.5 rounded-full">
              {unreadCount} unread
            </span>
          )}
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-mono font-bold text-ink-soft uppercase tracking-widest bg-white border border-line px-3 py-1.5 rounded-full">
            {messages.length} total
          </span>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700 leading-relaxed font-semibold">
          {errorMsg}
        </div>
      )}

      {/* Messages Stack */}
      <div className="space-y-4">
        {messages.map((item) => {
          const initials = item.name ? item.name.slice(0, 2).toUpperCase() : "IN";
          return (
            <div
              key={item.id}
              className={`bg-white border border-line rounded-2xl p-6 shadow-diffused hover:border-navy/15 transition-all duration-300 relative overflow-hidden ${
                !item.isRead ? "border-l-4 border-l-teal" : ""
              }`}
            >
              {/* Message Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-paper-dim text-navy font-bold text-xs flex items-center justify-center border border-line">
                    {initials}
                  </div>
                  <div>
                    <h3 className="font-bold text-ink text-sm">{item.name}</h3>
                    <p className="text-[11px] text-ink-soft font-mono mt-0.5">{item.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:self-start">
                  <span className="text-[10px] text-ink-soft font-mono mr-2">
                    {new Date(item.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  
                  <button
                    onClick={() => handleToggleRead(item.id, item.isRead)}
                    className={`h-8 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                      item.isRead
                        ? "border-line text-ink-soft hover:bg-paper-dim"
                        : "border-teal/30 bg-teal/5 text-teal hover:bg-teal/10"
                    }`}
                  >
                    {item.isRead ? <MailOpen size={13} /> : <Mail size={13} />}
                    {item.isRead ? "Read" : "Mark Read"}
                  </button>
                  
                  <button
                    onClick={() => openReply(item)}
                    className="h-8 px-3 rounded-lg border border-navy/20 bg-navy/5 text-navy hover:bg-navy/10 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Reply size={13} />
                    Reply
                  </button>

                  <button
                    onClick={() => handleDelete(item.id)}
                    className="h-8 w-8 rounded-lg border border-line text-ink-soft hover:text-red-500 hover:bg-red-50 flex items-center justify-center transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              {/* Message Subject & Body */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-mono font-bold text-gold-deep uppercase tracking-widest bg-gold/10 border border-gold/20 px-2 py-0.5 rounded-md">
                    Subject
                  </span>
                  <h4 className="text-xs font-bold text-ink">{item.subject || "General Inquiry"}</h4>
                </div>
                <div className="bg-paper-dim/50 rounded-xl p-4 border border-line text-[13px] text-ink-soft leading-relaxed font-serif">
                  {item.message}
                </div>
                {item.repliedAt && (
                  <div className="flex items-start gap-2 mt-3 pt-3 border-t border-line/60">
                    <CheckCircle2 size={14} className="text-teal shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-[10px] font-mono font-bold text-teal uppercase tracking-widest">
                        Replied {new Date(item.repliedAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                      <p className="text-[13px] text-ink-soft leading-relaxed mt-1 font-serif">
                        {item.replyMessage}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {messages.length === 0 && (
          <div className="bg-white border border-dashed border-line rounded-2xl p-14 text-center text-ink-soft text-xs">
            No inquiries logged in the database yet.
          </div>
        )}
      </div>

      {replyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg border border-line overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-line">
              <div>
                <p className="font-mono text-[10px] font-bold tracking-widest text-gold-deep uppercase">
                  Reply to
                </p>
                <h3 className="text-sm font-bold text-ink mt-0.5">
                  {replyTarget.name} &lt;{replyTarget.email}&gt;
                </h3>
              </div>
              <button
                onClick={closeReply}
                className="h-8 w-8 rounded-lg text-ink-soft hover:text-ink hover:bg-paper-dim flex items-center justify-center transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-paper-dim/50 rounded-xl p-3 border border-line text-xs text-ink-soft leading-relaxed max-h-24 overflow-y-auto">
                <span className="font-bold text-ink">{replyTarget.subject || "General Inquiry"}: </span>
                {replyTarget.message}
              </div>

              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                rows={6}
                placeholder="Write your reply..."
                className="w-full rounded-xl border border-line p-3 text-sm text-ink placeholder:text-ink-soft/60 focus:outline-none focus:ring-2 focus:ring-navy/20 focus:border-navy/30 resize-none"
                disabled={sendingReply}
              />

              {replyError && (
                <p className="text-xs text-red-600 font-semibold">{replyError}</p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  onClick={closeReply}
                  disabled={sendingReply}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-ink-soft hover:bg-paper-dim transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSendReply}
                  disabled={sendingReply || !replyText.trim()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-navy hover:bg-navy-deep disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Send size={13} />
                  {sendingReply ? "Sending..." : "Send Reply"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
