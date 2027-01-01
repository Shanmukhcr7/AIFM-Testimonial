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
    <div className="mx-auto mb-8 flex max-w-xl flex-col items-center justify-between gap-3 rounded-2xl border border-[#E9EDF3] bg-[#F5F7FB] px-4 py-3 text-sm sm:flex-row">
      <div className="flex items-center gap-2.5 text-[#172033]">
        <RotateCcw className="h-4 w-4 shrink-0 text-[#5277E8]" />
        <span>
          Welcome back, <strong className="font-semibold">{session.studentName}</strong>
        </span>
      </div>
      <Link
        href={targetHref}
        className="inline-flex items-center gap-1.5 rounded-xl bg-[#5277E8] px-4 py-1.5 text-xs font-medium text-white transition hover:bg-[#4366D6]"
      >
        Resume Recording
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
