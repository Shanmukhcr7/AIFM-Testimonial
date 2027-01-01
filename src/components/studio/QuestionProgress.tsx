"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { TESTIMONIAL_QUESTIONS } from "@/lib/constants";
import type { PublicSubmissionView } from "@/types/submission";
import { cn } from "@/lib/utils";

interface QuestionProgressProps {
  currentQuestion: number;
  videos: PublicSubmissionView["videos"];
  onSelectQuestion: (qNum: number) => void;
  disabled?: boolean;
}

export function QuestionProgress({
  currentQuestion,
  videos,
  onSelectQuestion,
  disabled = false,
}: QuestionProgressProps) {
  const completedCount = TESTIMONIAL_QUESTIONS.filter((q) => {
    const st = videos[String(q.number)]?.uploadStatus;
    return st === "recorded" || st === "uploaded";
  }).length;
  const progressPercent = (completedCount / TESTIMONIAL_QUESTIONS.length) * 100;

  return (
    <div className="w-full space-y-3">
      <div className="flex items-center justify-between text-xs font-semibold tracking-[0.18em] uppercase">
        <span className="text-[#3B82F6]">
          QUESTION {String(currentQuestion).padStart(2, "0")} OF 05
        </span>
        <span className="text-white/55">
          {completedCount} / 5 Saved
        </span>
      </div>

      {/* Animated Progress Bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#171B3A]">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6]"
          initial={{ width: 0 }}
          animate={{ width: `${Math.max(progressPercent, (currentQuestion / 5) * 15)}%` }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        />
      </div>

      {/* Step Pills */}
      <div className="grid grid-cols-5 gap-2">
        {TESTIMONIAL_QUESTIONS.map((q) => {
          const st = videos[String(q.number)]?.uploadStatus;
          const isUploaded = st === "recorded" || st === "uploaded";
          const isCurrent = q.number === currentQuestion;
          // Allow navigating to any completed question, current question, or next unlocked question
          const canNavigate =
            !disabled && (isUploaded || isCurrent || q.number <= completedCount + 1);

          return (
            <button
              key={q.number}
              type="button"
              disabled={!canNavigate}
              onClick={() => canNavigate && onSelectQuestion(q.number)}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-medium transition-all",
                isCurrent
                  ? "border-[#3B82F6] bg-[#3B82F6]/20 text-white shadow-sm shadow-[#3B82F6]/20"
                  : isUploaded
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                    : canNavigate
                      ? "border-white/15 bg-white/5 text-white/70 hover:border-white/30 cursor-pointer"
                      : "border-white/5 bg-white/[0.02] text-white/30 cursor-not-allowed"
              )}
            >
              {isUploaded ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : (
                <span className="font-[family-name:var(--font-ropa-sans)]">
                  0{q.number}
                </span>
              )}
              <span className="hidden truncate sm:inline">{q.shortTitle}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
