import React from "react";
import Link from "next/link";

export const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-paper text-ink border-t border-line/50 pt-10 pb-6">
      <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-6 lg:px-8">

        {/* Middle Row: Massive Centered Headline with Premium Bi-color Gradient */}
        <div className="pt-6 pb-12 md:pt-8 md:pb-16 text-center select-none overflow-hidden">
          <h1 className="text-[10vw] md:text-[12vw] font-serif font-extrabold leading-none tracking-tighter text-transparent bg-clip-text bg-linear-to-b from-navy/18 via-gold/10 to-transparent">
            VBGS
          </h1>
        </div>

        {/* Bottom Row: Navigation Links + Legal Details, Registration, Copyright in Minimal Grid */}
        <div className="pt-4 border-t border-line/40 flex flex-col lg:flex-row items-start lg:items-center justify-between text-[10px] text-ink-soft/50 gap-y-4 lg:gap-x-8 font-mono uppercase tracking-wider">
          {/* Inline Navigation Links (Editorial uppercase wide-tracking) */}
          <nav className="flex flex-wrap items-center gap-x-6 gap-y-3 text-[11px] font-sans tracking-widest text-ink-soft/75">
            <Link href="/projects" className="hover:text-gold transition-colors duration-200">
              Projects
            </Link>
            <Link href="/gallery" className="hover:text-gold transition-colors duration-200">
              Gallery
            </Link>
            <Link href="/stories" className="hover:text-gold transition-colors duration-200">
              Stories
            </Link>
            <Link href="/about" className="hover:text-gold transition-colors duration-200">
              About
            </Link>
            <Link href="/contact" className="hover:text-gold transition-colors duration-200">
              Contact
            </Link>
            <Link href="/privacypolicy" className="hover:text-gold transition-colors duration-200">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-gold transition-colors duration-200">
              Terms
            </Link>
            <Link href="/sitemap" className="hover:text-gold transition-colors duration-200">
              Sitemap
            </Link>
          </nav>

          <span className="text-center">© {currentYear} VBGS Charitable Trust</span>
        </div>
      </div>
    </footer>
  );
};
