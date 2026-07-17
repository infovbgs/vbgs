"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, AlertTriangle, X } from "lucide-react";

export function ToastNotification() {
  const pathname = usePathname();
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    const msg = sessionStorage.getItem("toast_msg");
    const type = sessionStorage.getItem("toast_type") as "success" | "error" | null;

    if (msg) {
      sessionStorage.removeItem("toast_msg");
      sessionStorage.removeItem("toast_type");

      // Defer state update to avoid synchronous render cascade inside useEffect
      const stateTimer = setTimeout(() => {
        setToast({ message: msg, type: type || "success" });
      }, 0);

      const hideTimer = setTimeout(() => {
        setToast(null);
      }, 2000);

      return () => {
        clearTimeout(stateTimer);
        clearTimeout(hideTimer);
      };
    }
  }, [pathname]);

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="fixed top-6 right-6 z-9999 max-w-sm w-full bg-white border border-line rounded-2xl shadow-diffused p-4 flex items-start gap-3 select-none"
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          )}

          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-navy">
              {toast.type === "success" ? "Success" : "Notification"}
            </p>
            <p className="text-xs text-ink-soft mt-1 leading-relaxed wrap-break-word font-medium">
              {toast.message}
            </p>
          </div>

          <button
            onClick={() => setToast(null)}
            className="text-ink-soft hover:text-ink p-0.5 rounded-lg hover:bg-paper-dim transition-colors cursor-pointer bg-transparent border-none outline-none"
          >
            <X size={14} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
