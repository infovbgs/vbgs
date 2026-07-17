"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

export const Hero: React.FC = () => {
  const images = [
    "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?q=80&w=1600&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1542810634-71277d95dcbb?q=80&w=1600&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1489710437720-ebb67ec84dd2?q=80&w=1600&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1509062522246-3755977927d7?q=80&w=1600&auto=format&fit=crop",
  ];

  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % images.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [images.length]);

  return (
    <section className="relative w-full h-[calc(100vh-78px)] min-h-[450px] overflow-hidden">
      {/* Photo Slider */}
      <div className="absolute inset-0 z-0">
        <AnimatePresence mode="wait">
          <motion.img
            key={currentIndex}
            src={images[currentIndex]}
            alt="VBGS Charitable Trust outreach"
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2, ease: "easeInOut" }}
            className="absolute inset-0 w-full h-full object-cover"
          />
        </AnimatePresence>
      </div>

      {/* Overlay */}
      <div className="absolute inset-0 z-10 bg-black/50" />

      {/* Content */}
      <div className="relative z-20 h-full flex flex-col justify-center items-center text-center px-6">
        <div className="max-w-2xl space-y-5">
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-4xl sm:text-5xl lg:text-6xl font-serif font-semibold leading-[1.1] text-gold"
          >
            VBGS Charitable Trust
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-base sm:text-lg text-white/80 leading-relaxed max-w-xl mx-auto"
          >
            We bring education, nutrition, and healthcare to the villages that
            need it most. Every rupee you give reaches a child directly.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex flex-wrap justify-center gap-3 pt-1"
          >
            <Link
              href="/donate"
              className="bg-white text-navy hover:bg-paper px-7 py-3 rounded-xl font-semibold text-sm transition-all active:scale-95 shadow-md"
            >
              Donate Now
            </Link>
            <Link
              href="/projects"
              className="border border-white/40 text-white hover:bg-white/10 hover:border-white px-7 py-3 rounded-xl font-semibold text-sm transition-all active:scale-95"
            >
              Our Projects
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
