"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, User, LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export const Header: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();

  const navigation = [
    { name: "Home", href: "/" },
    { name: "Projects", href: "/projects" },
    { name: "Gallery", href: "/gallery" },
    { name: "Stories", href: "/stories" },
    { name: "About", href: "/about" },
    { name: "Contact", href: "/contact" },
  ];

  const isActive = (href: string) => pathname === href;

  const handleLogout = () => {
    logout();
    setAccountMenuOpen(false);
    setIsOpen(false);
    router.push("/");
  };

  const initials = user?.name
    ? user.name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase()
    : "";

  return (
    <header className="sticky top-0 z-50 w-full border-b border-line bg-paper/92 backdrop-blur-md">
      <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-6 lg:px-8">
        <div className="flex h-[78px] items-center justify-between">
          {/* Logo */}
          <div className="flex items-center">
            <Link
              href="/"
              className="flex items-center gap-3 font-serif font-semibold text-[21px] text-navy"
            >
              <Image
                src="/logos/vbgs_ledger_notext.png"
                alt="VBGS Logo"
                width={75}
                height={75}
                className="object-contain shrink-0 translate-y-[6px]"
              />
              <span>VBGS Charitable Trust</span>
            </Link>
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-[30px] text-[14.5px] font-medium text-ink">
            {navigation.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className={`relative py-1 transition-colors hover:text-teal group ${isActive(link.href) ? "text-teal font-semibold" : ""
                  }`}
              >
                {link.name}
                <span
                  className={`absolute left-0 bottom-[-2px] h-[2px] bg-gold transition-all duration-200 ${isActive(link.href) ? "w-full" : "w-0 group-hover:w-full"
                    }`}
                />
              </Link>
            ))}
          </nav>

          {/* Action CTA Buttons */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <>
                <Link
                  href="/donate"
                  className="bg-navy text-white px-5 py-2.5 rounded-xl shadow-diffused transition-transform hover:-translate-y-0.5 active:translate-y-0 font-semibold text-sm hover:bg-navy-deep"
                >
                  Donate Now
                </Link>
                <div className="relative">
                  <button
                    onClick={() => setAccountMenuOpen((v) => !v)}
                    className="appearance-none border-0 bg-transparent p-0 flex items-center"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy/10 text-[11px] font-bold text-navy">
                      {initials}
                    </span>
                  </button>
                  {accountMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setAccountMenuOpen(false)}
                      />
                      <div className="absolute right-0 top-[calc(100%+8px)] z-20 w-52 rounded-xl border border-line bg-white shadow-diffused overflow-hidden">
                        <div className="px-4 py-3 border-b border-line">
                          <p className="text-sm font-semibold text-navy truncate">
                            {user?.name}
                          </p>
                          <p className="text-xs text-ink-soft truncate">
                            {user?.email}
                          </p>
                        </div>
                        <Link
                          href="/account"
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center gap-2 px-4 py-2.5 text-sm text-ink hover:bg-paper-dim transition-colors"
                        >
                          <User className="h-4 w-4" />
                          My Account
                        </Link>
                        <button
                          onClick={handleLogout}
                          className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <LogOut className="h-4 w-4" />
                          Log Out
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-4 py-2.5 rounded-xl border border-line text-navy font-semibold text-sm hover:bg-paper-dim transition-colors"
                >
                  Login
                </Link>
                <Link
                  href="/signup"
                  className="bg-navy text-white px-5 py-2.5 rounded-xl shadow-diffused transition-transform hover:-translate-y-0.5 active:translate-y-0 font-semibold text-sm hover:bg-navy-deep"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          {/* Mobile hamburger Menu Button */}
          <div className="flex md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-navy hover:bg-paper-dim focus:outline-none"
            >
              {isOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden border-b border-line bg-paper px-6 pt-2 pb-4 space-y-1">
          {navigation.map((link) => (
            <Link
              key={link.name}
              href={link.href}
              onClick={() => setIsOpen(false)}
              className={`block px-3 py-2.5 rounded-lg text-base font-medium transition-colors ${isActive(link.href)
                ? "bg-paper-dim text-teal font-semibold"
                : "text-ink hover:bg-paper-dim/50"
                }`}
            >
              {link.name}
            </Link>
          ))}
          <div className="pt-4 border-t border-line space-y-2">
            {isAuthenticated ? (
              <>
                <Link
                  href="/donate"
                  onClick={() => setIsOpen(false)}
                  className="flex w-full items-center justify-center rounded-xl bg-navy py-3 text-base font-semibold text-white shadow-diffused hover:bg-navy-deep"
                >
                  Donate Now
                </Link>
                <Link
                  href="/account"
                  onClick={() => setIsOpen(false)}
                  className="flex w-full items-center justify-center rounded-xl border border-line py-3 text-base font-semibold text-navy hover:bg-paper-dim"
                >
                  My Account
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center rounded-xl border border-line py-3 text-base font-semibold text-red-600 hover:bg-red-50"
                >
                  Log Out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setIsOpen(false)}
                  className="flex w-full items-center justify-center rounded-xl border border-line py-3 text-base font-semibold text-navy hover:bg-paper-dim"
                >
                  Login
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setIsOpen(false)}
                  className="flex w-full items-center justify-center rounded-xl bg-navy py-3 text-base font-semibold text-white shadow-diffused hover:bg-navy-deep"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
