"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";
import { fetchStudentApi, getStoredSubmissionId } from "@/lib/student-session-client";
import type { PublicSubmissionView } from "@/types/submission";

export function ResumeBanner() {
  const [session, setSession] = useState<PublicSubmissionView | null>(null);

  useEffect(() => {
    const id = getStoredSubmissionId();
    if (!id) return;

    fetchStudentApi("/api/submissions/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.submission && data.submission.submissionStatus !== "completed") {
          setSession(data.submission);
        }
      })
      .catch(() => {});
  }, []);

  if (!session) return null;

  const targetHref =
    session.submissionStatus === "ready_for_review" ? "/review" : "/record";

  return (
    <div className="mx-auto mb-8 flex max-w-2xl flex-col items-center justify-between gap-3 rounded-2xl border border-[#3B82F6]/30 bg-[#171B3A]/60 px-5 py-3.5 text-sm sm:flex-row">
      <div className="flex items-center gap-3">
        <RotateCcw className="h-4 w-4 shrink-0 text-[#3B82F6]" />
        <span className="text-white/85">
          Welcome back, <strong className="text-white">{session.studentName}</strong>{" "}
          <span className="text-white/50">({session.submissionId})</span>
        </span>
      </div>
      <Link
        href={targetHref}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[#3B82F6] px-4 py-1.5 text-xs font-semibold text-white transition hover:brightness-110"
      >
        Resume Recording
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
