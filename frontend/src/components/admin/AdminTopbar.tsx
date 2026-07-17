"use client";
import { API_BASE_URL } from "@/lib/api";


import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bell, User, LogOut, UserCircle, CheckCheck } from "lucide-react";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface AdminNotification {
  id: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

const POLL_INTERVAL_MS = 30000;

function timeAgo(iso: string): string {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

const getInitials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

export function AdminTopbar() {
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const userStr = sessionStorage.getItem("admin_user");
    if (userStr) {
      try {
        // sessionStorage is only reachable client-side post-mount.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAdmin(JSON.parse(userStr));
      } catch {
        // ignore corrupt storage
      }
    }
  }, []);

  const fetchUnreadCount = useCallback(async () => {
    const token = sessionStorage.getItem("admin_token");
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/admin/notifications/unread-count`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUnreadCount(data.count ?? 0);
      }
    } catch {
      // ignore transient network errors on poll
    }
  }, []);

  useEffect(() => {
    // Initial fetch plus a background poll for a live-feeling badge count
    // without needing a websocket connection.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  // Close open dropdowns on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const openNotifications = async () => {
    setProfileOpen(false);
    const next = !notifOpen;
    setNotifOpen(next);
    if (next) {
      setLoadingNotifs(true);
      const token = sessionStorage.getItem("admin_token");
      try {
        const res = await fetch(`${API_BASE_URL}/admin/notifications`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          setNotifications(await res.json());
        }
      } catch {
        // ignore
      } finally {
        setLoadingNotifs(false);
      }
    }
  };

  const markAllRead = async () => {
    const token = sessionStorage.getItem("admin_token");
    try {
      await fetch(`${API_BASE_URL}/admin/notifications/read-all`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("admin_token");
    sessionStorage.removeItem("admin_user");
    router.push("/admin/login");
  };

  return (
    <div
      ref={containerRef}
      className="sticky top-0 z-30 flex items-center justify-end gap-2 border-b border-line bg-paper-dim/95 backdrop-blur px-6 md:px-10 lg:px-12 py-3"
    >
      {/* Notifications */}
      <div className="relative">
        <button
          onClick={openNotifications}
          className="relative h-9 w-9 rounded-full bg-white border border-line flex items-center justify-center text-ink-soft hover:text-navy transition-colors"
          aria-label="Notifications"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>

        {notifOpen && (
          <div className="absolute right-0 top-[calc(100%+8px)] w-80 max-w-[calc(100vw-3rem)] rounded-xl border border-line bg-white shadow-diffused overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-line">
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-navy uppercase tracking-wider">Notifications</p>
                <span className="font-mono text-[10px] font-bold text-white bg-navy px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                  {unreadCount}
                </span>
              </div>
              <button
                onClick={markAllRead}
                disabled={unreadCount === 0}
                className="flex items-center gap-1 text-[10px] font-semibold text-teal hover:underline disabled:text-ink-soft/50 disabled:no-underline disabled:cursor-not-allowed"
              >
                <CheckCheck className="h-3 w-3" />
                Mark all read
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto">
              {loadingNotifs ? (
                <p className="text-xs text-ink-soft text-center py-8">Loading...</p>
              ) : notifications.length === 0 ? (
                <p className="text-xs text-ink-soft text-center py-8">No notifications yet.</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`px-4 py-3 border-b border-line last:border-b-0 ${
                      n.read ? "" : "bg-teal/5"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {!n.read && (
                        <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-teal shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-ink">{n.title}</p>
                        <p className="text-[11px] text-ink-soft mt-0.5 leading-relaxed">
                          {n.message}
                        </p>
                        <p className="text-[10px] text-ink-soft/70 font-mono mt-1">
                          {timeAgo(n.createdAt)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Profile */}
      <div className="relative">
        <button
          onClick={() => {
            setNotifOpen(false);
            setProfileOpen((v) => !v);
          }}
          className="h-9 w-9 rounded-full bg-white border border-line flex items-center justify-center text-ink-soft hover:text-navy transition-colors text-[11px] font-bold"
          aria-label="Account"
        >
          {admin ? getInitials(admin.name) : <User className="w-4 h-4" />}
        </button>

        {profileOpen && (
          <div className="absolute right-0 top-[calc(100%+8px)] w-56 rounded-xl border border-line bg-white shadow-diffused overflow-hidden">
            <div className="px-4 py-3 border-b border-line">
              <p className="text-sm font-semibold text-navy truncate">
                {admin?.name || "Administrator"}
              </p>
              <p className="text-xs text-ink-soft truncate">{admin?.email}</p>
              {admin?.role && (
                <p className="text-[10px] font-mono uppercase tracking-wider text-gold-deep mt-1">
                  {admin.role}
                </p>
              )}
            </div>
            <Link
              href="/admin/dashboard/profile"
              onClick={() => setProfileOpen(false)}
              className="flex items-center gap-2 px-4 py-2.5 text-sm text-ink hover:bg-paper-dim transition-colors"
            >
              <UserCircle className="h-4 w-4" />
              My Profile
            </Link>
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Log Out
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
