"use client";

import { motion } from "framer-motion";

export function CinematicBackground() {
  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#08090D]"
      aria-hidden="true"
    >
      <div className="aifm-grid-bg absolute inset-0 opacity-60" />

      <motion.div
        initial={{ opacity: 0.35, scale: 0.95 }}
        animate={{ opacity: [0.35, 0.55, 0.35], scale: [0.95, 1.05, 0.95] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -top-40 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-[#3B82F6]/15 blur-[130px]"
      />

      <motion.div
        initial={{ opacity: 0.25, scale: 1 }}
        animate={{ opacity: [0.25, 0.45, 0.25], scale: [1, 1.08, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -bottom-48 right-0 h-[480px] w-[480px] rounded-full bg-[#8B5CF6]/15 blur-[140px]"
      />

      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#08090D]/30 to-[#08090D]" />
    </div>
  );
}
