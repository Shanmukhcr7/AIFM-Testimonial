"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Film,
  Loader2,
  RotateCcw,
  Send,
} from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { CinematicBackground } from "@/components/ui/CinematicBackground";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TESTIMONIAL_QUESTIONS } from "@/lib/constants";
import {
  clearSubmissionRecordings,
  getLocalRecording,
  type StoredRecording,
} from "@/lib/indexeddb";
import { fetchStudentApi } from "@/lib/student-session-client";
import { preloadFFmpeg, stitchVideosIntoOne } from "@/lib/video-stitcher";
import { uploadVideoToDrive } from "@/lib/video-uploader";
import { formatBytes } from "@/lib/utils";
import type { PublicSubmissionView } from "@/types/submission";

export default function ReviewPage() {
  const router = useRouter();
  const [submission, setSubmission] = useState<PublicSubmissionView | null>(null);
  const [localVideos, setLocalVideos] = useState<Record<number, StoredRecording>>({});
  const [previewUrls, setPreviewUrls] = useState<Record<number, string>>({});
  const previewUrlsRef = useRef<Record<number, string>>({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadStepText, setUploadStepText] = useState<string>("");
  const [uploadPercent, setUploadPercent] = useState<number>(0);

  useEffect(() => {
    preloadFFmpeg();

    let active = true;
    async function load() {
      try {
        const res = await fetchStudentApi("/api/submissions/me");
        if (!res.ok) {
          if (res.status === 401) {
            router.replace("/");
            return;
          }
          throw new Error("Unable to load your recordings.");
        }
        const data = await res.json();
        if (!active) return;
        const sub = data.submission as PublicSubmissionView;
        if (sub.submissionStatus === "completed") {
          router.replace("/complete");
          return;
        }
        setSubmission(sub);

        const loadedLocals: Record<number, StoredRecording> = {};
        const urls: Record<number, string> = {};
        for (const q of TESTIMONIAL_QUESTIONS) {
          const rec = await getLocalRecording(sub.submissionId, q.number).catch(
            () => null
          );
          if (rec && rec.blob && rec.blob.size > 0) {
            loadedLocals[q.number] = rec;
            urls[q.number] = URL.createObjectURL(rec.blob);
          }
        }

        if (!active) {
          Object.values(urls).forEach((u) => URL.revokeObjectURL(u));
          return;
        }

        previewUrlsRef.current = urls;
        setLocalVideos(loadedLocals);
        setPreviewUrls(urls);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load review.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();

    return () => {
      active = false;
      Object.values(previewUrlsRef.current).forEach((u) => URL.revokeObjectURL(u));
    };
  }, [router]);

  async function handleFinalSubmit() {
    if (!submission) return;
    setSubmitting(true);
    setError(null);

    try {
      const blobs: Blob[] = [];
      for (const q of TESTIMONIAL_QUESTIONS) {
        const local = localVideos[q.number];
        if (!local || !local.blob) {
          throw new Error(
            `Question 0${q.number} recording is missing. Please record Question 0${q.number} first.`
          );
        }
        blobs.push(local.blob);
      }

      setUploadStepText("Combining your five recordings...");
      setUploadPercent(15);

      const mimeHint = localVideos[1]?.mimeType || blobs[0]?.type;
      const stitched = await stitchVideosIntoOne(blobs, mimeHint);

      setUploadStepText("Saving your testimonial...");
      setUploadPercent(30);

      const result = await uploadVideoToDrive({
        questionNumber: 0,
        blob: stitched.blob,
        mimeType: stitched.mimeType,
        onProgress: (p) => {
          setUploadPercent(Math.min(100, 30 + Math.round(p * 0.7)));
        },
      });

      await clearSubmissionRecordings(submission.submissionId);

      if (result.whatsappUrl && typeof window !== "undefined") {
        window.sessionStorage.setItem("aifm_whatsapp_url", result.whatsappUrl);
      }

      router.push("/complete");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
      setConfirmOpen(false);
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white text-[#172033]">
        <Loader2 className="h-7 w-7 animate-spin text-[#5277E8]" />
        <p className="mt-3 text-sm text-[#64748B]">Loading your recordings...</p>
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white px-4 text-center text-[#172033]">
        <AlertCircle className="h-9 w-9 text-amber-500" />
        <p className="mt-3 text-sm text-[#64748B]">
          {error || "No active submission found."}
        </p>
        <Link href="/" className="mt-5">
          <Button>Start New Testimonial</Button>
        </Link>
      </div>
    );
  }

  const allReady = TESTIMONIAL_QUESTIONS.every(
    (q) => Boolean(localVideos[q.number]?.blob)
  );

  const canSubmit =
    allReady &&
    Boolean(submission.studentName) &&
    Boolean(submission.whatsappNumber) &&
    submission.consentAccepted;

  return (
    <div className="relative flex min-h-screen flex-col">
      <CinematicBackground />
      <Navbar
        rightSlot={
          <span className="rounded-lg border border-[#E9EDF3] bg-[#F8FAFC] px-2.5 py-1 font-mono text-xs text-[#64748B]">
            {submission.submissionId}
          </span>
        }
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="mb-10 text-center"
        >
          <h1 className="font-[family-name:var(--font-ropa-sans)] text-3xl font-normal tracking-tight text-[#172033] sm:text-5xl">
            Your Story, Ready To Share.
          </h1>
          <p className="mt-3 text-sm text-[#64748B] sm:text-base">
            Take a moment to review your five recordings.
          </p>
        </motion.div>

        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {TESTIMONIAL_QUESTIONS.map((q) => {
            const local = localVideos[q.number];
            const localUrl = previewUrls[q.number];
            const hasVideo = Boolean(localUrl);
            const fileSize = local?.blob.size;

            return (
              <Card key={q.number} className="flex flex-col overflow-hidden p-4">
                <div className="mb-3 flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-medium tracking-[0.12em] text-[#5277E8] uppercase">
                      Question 0{q.number}
                    </span>
                    <h2 className="mt-0.5 text-sm font-semibold text-[#172033]">
                      {q.shortTitle}
                    </h2>
                  </div>

                  {hasVideo ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF8F1] px-2.5 py-0.5 text-[11px] font-medium text-[#16A36A]">
                      <CheckCircle2 className="h-3 w-3" />
                      Recorded
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700">
                      Missing
                    </span>
                  )}
                </div>

                <div className="relative mx-auto w-full max-w-[260px] aspect-video overflow-hidden rounded-xl border border-[#E9EDF3] bg-[#F8FAFC] sm:max-w-none">
                  {hasVideo ? (
                    <video
                      src={localUrl}
                      controls
                      preload="metadata"
                      playsInline
                      className="h-full w-full object-contain bg-black"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center text-[#94A3B8]">
                      <Film className="h-7 w-7" />
                      <span className="mt-1.5 text-xs">Not recorded yet</span>
                    </div>
                  )}
                </div>

                <div className="mt-3.5 flex items-center justify-between gap-3">
                  <span className="text-xs text-[#94A3B8]">
                    {hasVideo && fileSize ? formatBytes(fileSize) : "Pending"}
                  </span>

                  <Link href={`/record?q=${q.number}`}>
                    <Button variant="outline" size="sm" disabled={submitting}>
                      <RotateCcw className="h-3.5 w-3.5" />
                      {hasVideo ? "Retake" : "Record"}
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Final Submit Bar */}
        <Card className="mt-8 p-6 sm:p-8">
          <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-base font-semibold text-[#172033]">
                Ready to submit, {submission.studentName}?
              </h3>
              <p className="mt-1 text-sm text-[#64748B]">
                {allReady
                  ? "All five clips are ready to be combined and submitted."
                  : "Please record all five questions before submitting."}
              </p>
            </div>

            <Button
              size="lg"
              disabled={!canSubmit || submitting}
              onClick={() => setConfirmOpen(true)}
              className="w-full shrink-0 sm:w-auto"
            >
              <Send className="h-4 w-4" />
              Submit My Testimonial
            </Button>
          </div>
        </Card>
      </main>

      {/* Confirmation & Merge/Upload Modal */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/35 p-4 backdrop-blur-xs"
        >
          <Card className="w-full max-w-md p-6 shadow-xl">
            {submitting ? (
              <div className="py-4 text-center">
                <Loader2 className="mx-auto h-9 w-9 animate-spin text-[#5277E8]" />
                <h3 className="mt-4 font-[family-name:var(--font-ropa-sans)] text-xl font-normal text-[#172033]">
                  Submitting Your Story
                </h3>
                <p className="mt-1.5 text-xs text-[#64748B]">{uploadStepText}</p>
                <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-[#E9EDF3]">
                  <div
                    className="h-full rounded-full bg-[#5277E8] transition-all duration-300"
                    style={{ width: `${uploadPercent}%` }}
                  />
                </div>
                <p className="mt-2 font-mono text-xs text-[#64748B]">
                  {uploadPercent}%
                </p>
              </div>
            ) : (
              <>
                <h3 className="font-[family-name:var(--font-ropa-sans)] text-xl font-normal text-[#172033]">
                  Submit Your Testimonial?
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                  Your five recordings will be combined into one complete video and
                  submitted to AIFM.
                </p>
                <div className="mt-6 flex items-center justify-end gap-3">
                  <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleFinalSubmit}>
                    Submit My Testimonial
                  </Button>
                </div>
              </>
            )}
          </Card>
        </div>
      )}

      <Footer />
    </div>
  );
}
