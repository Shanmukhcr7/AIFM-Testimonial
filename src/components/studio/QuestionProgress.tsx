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
  const progressPercent = Math.max(
    (completedCount / TESTIMONIAL_QUESTIONS.length) * 100,
    (currentQuestion / TESTIMONIAL_QUESTIONS.length) * 20
  );

  return (
    <div className="w-full space-y-3">
      <div className="flex items-center justify-between text-xs font-medium">
        <span className="tracking-[0.14em] text-[#5277E8] uppercase">
          Question {String(currentQuestion).padStart(2, "0")} / 05
        </span>
        <span className="text-[#64748B]">{completedCount} of 5 recorded</span>
      </div>

      {/* Thin, elegant blue progress bar */}
      <div className="h-1 w-full overflow-hidden rounded-full bg-[#E9EDF3]">
        <motion.div
          className="h-full rounded-full bg-[#5277E8]"
          initial={{ width: 0 }}
          animate={{ width: `${progressPercent}%` }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        />
      </div>

      {/* Minimal Step Pills */}
      <div className="grid grid-cols-5 gap-2">
        {TESTIMONIAL_QUESTIONS.map((q) => {
          const st = videos[String(q.number)]?.uploadStatus;
          const isCompleted = st === "recorded" || st === "uploaded";
          const isCurrent = q.number === currentQuestion;
          const canNavigate =
            !disabled && (isCompleted || isCurrent || q.number <= completedCount + 1);

          return (
            <button
              key={q.number}
              type="button"
              disabled={!canNavigate}
              onClick={() => canNavigate && onSelectQuestion(q.number)}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-medium transition-all",
                isCurrent
                  ? "border-[#5277E8] bg-[#EAF0FF] text-[#172033]"
                  : isCompleted
                    ? "border-[#E9EDF3] bg-[#F8FAFC] text-[#172033] hover:border-[#16A36A]/40 cursor-pointer"
                    : canNavigate
                      ? "border-[#E9EDF3] bg-white text-[#64748B] hover:bg-[#F8FAFC] cursor-pointer"
                      : "border-[#E9EDF3]/60 bg-[#F8FAFC]/60 text-[#94A3B8] cursor-not-allowed"
              )}
            >
              {isCompleted ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-[#16A36A]" />
              ) : (
                <span>0{q.number}</span>
              )}
              <span className="hidden truncate sm:inline">{q.shortTitle}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
