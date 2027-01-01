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
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { CinematicBackground } from "@/components/ui/CinematicBackground";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TESTIMONIAL_QUESTIONS } from "@/lib/constants";
import {
  deleteLocalRecording,
  getLocalRecording,
  type StoredRecording,
} from "@/lib/indexeddb";
import { fetchStudentApi } from "@/lib/student-session-client";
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

        // Load all locally recorded videos from IndexedDB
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
      let currentSub = submission;

      // Upload all 5 videos into the student's Google Drive subfolder on submit
      for (const q of TESTIMONIAL_QUESTIONS) {
        const serverStatus = currentSub.videos[String(q.number)]?.uploadStatus;
        if (serverStatus === "uploaded") {
          continue;
        }

        const local = localVideos[q.number];
        if (!local || !local.blob) {
          throw new Error(
            `Question 0${q.number} recording is missing. Please record Question 0${q.number} first.`
          );
        }

        setUploadStepText(
          `Uploading video ${q.number} of 5 (${q.shortTitle}) to Google Drive...`
        );
        setUploadPercent(Math.round(((q.number - 1) / 5) * 100));

        currentSub = await uploadVideoToDrive({
          questionNumber: q.number,
          blob: local.blob,
          mimeType: local.mimeType || local.blob.type || "video/webm",
          onProgress: (p) => {
            const overall = Math.round(((q.number - 1 + p / 100) / 5) * 100);
            setUploadPercent(overall);
          },
        });

        setSubmission(currentSub);
        await deleteLocalRecording(submission.submissionId, q.number);
      }

      setUploadStepText("Verifying all 5 videos in Google Drive...");
      setUploadPercent(100);

      const res = await fetchStudentApi("/api/submissions/submit", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Submission verification failed.");
      }

      if (data.whatsappUrl && typeof window !== "undefined") {
        window.sessionStorage.setItem("aifm_whatsapp_url", data.whatsappUrl);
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
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#08090D] text-white">
        <Loader2 className="h-8 w-8 animate-spin text-[#3B82F6]" />
        <p className="mt-3 text-sm text-white/60">Loading your recordings...</p>
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#08090D] px-4 text-center text-white">
        <AlertCircle className="h-10 w-10 text-amber-400" />
        <p className="mt-3 text-sm text-white/75">
          {error || "No active submission found."}
        </p>
        <Link href="/" className="mt-5">
          <Button>Start New Testimonial</Button>
        </Link>
      </div>
    );
  }

  const allReady = TESTIMONIAL_QUESTIONS.every((q) => {
    const hasLocal = Boolean(localVideos[q.number]?.blob);
    const isUploaded =
      submission.videos[String(q.number)]?.uploadStatus === "uploaded";
    return hasLocal || isUploaded;
  });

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
          <span className="rounded-lg border border-white/10 bg-[#171B3A]/60 px-2.5 py-1 text-xs text-white/80">
            {submission.submissionId}
          </span>
        }
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 text-center"
        >
          <p className="text-xs font-medium tracking-[0.22em] text-[#8B5CF6] uppercase">
            Step 3 of 3 — Final Review
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-ropa-sans)] text-3xl font-bold tracking-wide text-white sm:text-5xl">
            YOUR STORY IS ALMOST READY.
          </h1>
          <p className="mt-3 text-sm text-white/65 sm:text-base">
            Review all five recordings below. When you submit, all five videos
            will be uploaded together to your AIFM Google Drive folder.
          </p>
        </motion.div>

        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          {TESTIMONIAL_QUESTIONS.map((q) => {
            const local = localVideos[q.number];
            const localUrl = previewUrls[q.number];
            const video = submission.videos[String(q.number)];
            const isUploaded = video?.uploadStatus === "uploaded";
            const hasVideo = Boolean(localUrl) || isUploaded;
            const fileSize = local?.blob.size ?? video?.fileSize;

            return (
              <Card key={q.number} className="flex flex-col overflow-hidden p-5">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-semibold tracking-[0.18em] text-[#3B82F6] uppercase">
                      Question 0{q.number}
                    </span>
                    <h2 className="mt-0.5 text-sm font-semibold text-white">
                      {q.shortTitle}
                    </h2>
                  </div>

                  {isUploaded ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      Uploaded
                    </span>
                  ) : hasVideo ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#3B82F6]/30 bg-[#3B82F6]/10 px-2.5 py-1 text-[11px] font-medium text-[#3B82F6]">
                      <CheckCircle2 className="h-3 w-3" />
                      Attached
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300">
                      Missing
                    </span>
                  )}
                </div>

                <div className="relative mx-auto w-full max-w-[320px] aspect-video overflow-hidden rounded-xl border border-white/10 bg-black sm:max-w-none">
                  {hasVideo ? (
                    <video
                      src={localUrl ?? `/api/videos/stream/${q.number}`}
                      controls
                      preload="metadata"
                      playsInline
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center text-white/40">
                      <Film className="h-8 w-8" />
                      <span className="mt-2 text-xs">Not recorded yet</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="text-xs text-white/45">
                    {hasVideo && fileSize
                      ? formatBytes(fileSize)
                      : "Pending recording"}
                  </span>

                  <Link href={`/record?q=${q.number}`}>
                    <Button variant="secondary" size="sm" disabled={submitting}>
                      <RotateCcw className="h-3.5 w-3.5" />
                      {hasVideo ? "Retake" : "Record Now"}
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Final Submit Box */}
        <Card className="mt-8 p-6 sm:p-8">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-lg font-semibold text-white">
                Ready to submit, {submission.studentName}?
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-white/60 sm:text-sm">
                {allReady
                  ? "All five recordings are attached. Click below to upload all five videos to your AIFM Google Drive folder and complete your submission."
                  : "Please record all five questions before submitting."}
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-white/45">
                <ShieldCheck className="h-3.5 w-3.5 text-[#3B82F6]" />
                Submission ID: {submission.submissionId}
              </p>
            </div>

            <Button
              size="lg"
              disabled={!canSubmit || submitting}
              onClick={() => setConfirmOpen(true)}
              className="w-full shrink-0 sm:w-auto"
            >
              <Send className="h-4 w-4" />
              SUBMIT MY TESTIMONIAL
            </Button>
          </div>
        </Card>
      </main>

      {/* Confirmation & Batch Upload Modal */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <Card className="w-full max-w-md p-6">
            {submitting ? (
              <div className="py-4 text-center">
                <UploadCloud className="mx-auto h-10 w-10 animate-bounce text-[#3B82F6]" />
                <h3 className="mt-4 font-[family-name:var(--font-ropa-sans)] text-xl font-bold text-white">
                  UPLOADING TO AIFM DRIVE
                </h3>
                <p className="mt-2 text-xs text-white/75">{uploadStepText}</p>
                <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] transition-all duration-300"
                    style={{ width: `${uploadPercent}%` }}
                  />
                </div>
                <p className="mt-2 font-mono text-xs text-white/70">
                  {uploadPercent}% — Please keep this window open
                </p>
              </div>
            ) : (
              <>
                <h3 className="font-[family-name:var(--font-ropa-sans)] text-xl font-bold text-white">
                  CONFIRM FINAL SUBMISSION
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">
                  All five testimonial videos will now be uploaded into your AIFM
                  Google Drive folder and submitted for review. Ready to proceed?
                </p>
                <div className="mt-6 flex items-center justify-end gap-3">
                  <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleFinalSubmit}>
                    Upload &amp; Submit All 5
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
