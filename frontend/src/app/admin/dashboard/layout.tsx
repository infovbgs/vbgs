"use client";

import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { FileText, Mail, BookOpen, LayoutGrid, Home, Heart, Repeat, MessageSquareQuote, LogOut, Menu, X } from "lucide-react";
import { AdminTopbar } from "@/components/admin/AdminTopbar";

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [authorized, setAuthorized] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const checkAuth = async () => {
      const token = sessionStorage.getItem("admin_token");

      if (!token) {
        router.push("/admin/login");
      } else {
        setAuthorized(true);
      }
    };
    checkAuth();
  }, [router]);

  const handleLogout = () => {
    sessionStorage.removeItem("admin_token");
    sessionStorage.removeItem("admin_user");
    router.push("/admin/login");
  };

  if (!authorized) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center">
        <div className="flex items-center gap-3">
          <span className="h-2 w-2 rounded-full bg-gold animate-pulse" />
          <p className="font-mono text-xs text-ink-soft uppercase tracking-widest">
            Verifying security credentials...
          </p>
        </div>
      </div>
    );
  }

  // Grouped into short sections (rather than one undifferentiated column of
  // 9 icons) so the sidebar scans as "overview / content / people & money"
  // instead of a flat list.
  const menuGroups: { name: string; href: string; icon: typeof Home }[][] = [
    [{ name: "Overview & Stats", href: "/admin/dashboard", icon: Home }],
    [
      { name: "Manage Campaigns", href: "/admin/dashboard/projects", icon: Heart },
      { name: "Manage Stories", href: "/admin/dashboard/stories", icon: BookOpen },
      { name: "Manage Gallery", href: "/admin/dashboard/gallery", icon: LayoutGrid },
    ],
    [
      { name: "Contacts & Inquiries", href: "/admin/dashboard/contacts", icon: Mail },
      { name: "Reviews & Testimonials", href: "/admin/dashboard/reviews", icon: MessageSquareQuote },
    ],
    [
      { name: "Donations", href: "/admin/dashboard/donations", icon: Heart },
      { name: "Subscribers", href: "/admin/dashboard/subscribers", icon: FileText },
      { name: "Monthly Pledges", href: "/admin/dashboard/subscriptions", icon: Repeat },
    ],
  ];

  return (
    <div className="min-h-screen bg-paper-dim flex flex-col lg:flex-row font-sans">
      {/* Mobile Top Header */}
      <div className="lg:hidden w-full h-16 bg-navy border-b border-navy-deep px-4 flex items-center justify-between z-40 sticky top-0 shrink-0 shadow-sm">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="text-white/80 hover:text-white p-2 rounded-xl hover:bg-white/5 transition-colors focus:outline-none"
            aria-label="Open navigation menu"
          >
            <Menu className="h-6 w-6" />
          </button>
          <span className="font-serif font-semibold text-white tracking-wide text-xs sm:text-sm">
            VBGS Charitable Trust
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleLogout}
            className="p-2 text-white/50 hover:text-red-400 rounded-xl hover:bg-red-500/10 transition-colors"
            title="Logout"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Mobile Drawer (Overlay + Panel) */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />

            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="relative w-72 max-w-[80vw] bg-navy border-r border-navy-deep h-full flex flex-col justify-between p-6 z-10 shadow-2xl"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <Image
                      src="/logos/vbgs_ledger_notext.png"
                      alt="VBGS Logo"
                      width={38}
                      height={38}
                      className="object-contain shrink-0 brightness-0 invert"
                    />
                    <span className="font-serif font-semibold text-white tracking-wide text-lg">
                      VBGS
                    </span>
                  </div>
                  <button
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-white/60 hover:text-white p-1 rounded-xl hover:bg-white/5 transition-colors focus:outline-none"
                    aria-label="Close navigation menu"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <nav className="space-y-4">
                  {menuGroups.map((group, groupIdx) => (
                    <div key={groupIdx} className="space-y-1">
                      {group.map((item) => {
                        const Icon = item.icon;
                        const isActive = pathname === item.href;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileMenuOpen(false)}
                            className={`flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-150 ${isActive
                                ? "bg-white/10 text-gold font-semibold shadow-xs"
                                : "text-white/65 hover:text-white/90 hover:bg-white/5"
                              }`}
                          >
                            <Icon className={`h-4.5 w-4.5 shrink-0 ${isActive ? "text-gold" : ""}`} />
                            <span className="text-xs tracking-wide">{item.name}</span>
                          </Link>
                        );
                      })}
                      {groupIdx < menuGroups.length - 1 && (
                        <div className="h-px bg-white/5 my-2" />
                      )}
                    </div>
                  ))}
                </nav>
              </div>

              <div className="pt-4 border-t border-white/10">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-white/60 hover:text-red-400 hover:bg-red-500/10 transition-colors text-left"
                >
                  <LogOut className="h-4.5 w-4.5 shrink-0" />
                  <span className="text-xs font-semibold tracking-wide">Log Out</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-20 bg-navy flex-col shrink-0 border-r border-navy-deep lg:h-screen lg:sticky lg:top-0 z-40 shadow-[1px_0_10px_rgba(0,0,0,0.05)] overflow-y-auto no-scrollbar py-6 items-center">
        <nav className="flex flex-col items-center gap-1 w-full justify-center">
          {menuGroups.map((group, groupIdx) => (
            <React.Fragment key={groupIdx}>
              {groupIdx > 0 && (
                <div className="w-8 h-px bg-white/10 my-3" />
              )}
              <div className="flex flex-col items-center gap-1">
                {group.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`h-11 w-11 rounded-2xl flex items-center justify-center transition-all duration-200 relative group active:scale-95 ${isActive
                          ? "bg-white/10 text-gold shadow-xs"
                          : "text-white/45 hover:text-white/80 hover:bg-white/5"
                        }`}
                    >
                      {isActive && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-gold" />
                      )}
                      <Icon className={`h-5 w-5 shrink-0 transition-transform duration-200 ${isActive ? "scale-105" : "group-hover:scale-105"}`} />
                      <span className="absolute left-16 top-1/2 -translate-y-1/2 bg-navy-deep text-white text-[10px] font-medium tracking-wide px-3 py-1.5 rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-200 shadow-[0_4px_12px_rgba(0,0,0,0.3)] whitespace-nowrap hidden lg:inline border border-white/10 z-30">
                        {item.name}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </React.Fragment>
          ))}
        </nav>
      </aside>

      {/* Main dashboard content container */}
      <main className="flex-1 overflow-y-auto max-h-screen">
        <AdminTopbar />
        <div className="p-6 md:p-10 lg:p-12">
          <div className="max-w-6xl mx-auto">{children}</div>
        </div>
      </main>
    </div>
  );
}
