"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Film,
  FolderOpen,
  Loader2,
  MessageCircle,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TESTIMONIAL_QUESTIONS } from "@/lib/constants";
import { formatBytes } from "@/lib/utils";
import type { ReviewStatus, SubmissionRecord } from "@/types/submission";

function SubmissionDetailContent({ id }: { id: string }) {
  const [submission, setSubmission] = useState<SubmissionRecord | null>(null);
  const [whatsappUrl, setWhatsappUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingStatus, setSavingStatus] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(`/api/admin/submissions/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load submission.");
        if (active) {
          setSubmission(data.submission);
          setWhatsappUrl(data.studentWhatsappUrl ?? null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Error loading record.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  async function handleReviewChange(status: ReviewStatus) {
    if (!submission) return;
    setSavingStatus(true);
    try {
      const res = await fetch(`/api/admin/submissions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewStatus: status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update status.");
      setSubmission(data.submission);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status.");
    } finally {
      setSavingStatus(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-7 w-7 animate-spin text-[#3B82F6]" />
      </div>
    );
  }

  if (error || !submission) {
    return (
      <Card className="p-6 text-sm text-red-300">
        {error || "Submission not found."}
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/admin/submissions"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-white/65 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Submissions
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {submission.googleDriveFolderUrl && (
            <a
              href={submission.googleDriveFolderUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="secondary" size="sm">
                <FolderOpen className="h-3.5 w-3.5" />
                Open Drive Folder
                <ExternalLink className="h-3 w-3" />
              </Button>
            </a>
          )}
          {whatsappUrl && (
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
              <Button
                size="sm"
                className="bg-[#25D366] text-[#08090D] hover:brightness-110"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Message on WhatsApp
              </Button>
            </a>
          )}
        </div>
      </div>

      {/* Student Metadata Card */}
      <Card className="p-6">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-[11px] font-medium tracking-wider text-white/45 uppercase">
              Student Name
            </p>
            <p className="mt-1 text-lg font-bold text-white">
              {submission.studentName}
            </p>
            <p className="mt-0.5 font-mono text-xs text-[#3B82F6]">
              {submission.submissionId}
            </p>
          </div>

          <div>
            <p className="text-[11px] font-medium tracking-wider text-white/45 uppercase">
              WhatsApp Contact
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-white">
              <Phone className="h-3.5 w-3.5 text-[#3B82F6]" />
              {submission.countryCode} {submission.whatsappNumber}
            </p>
            <p className="mt-1 text-xs text-white/50">
              Submitted:{" "}
              {submission.completedAt
                ? new Date(submission.completedAt).toLocaleString()
                : "In progress"}
            </p>
          </div>

          <div>
            <p className="text-[11px] font-medium tracking-wider text-white/45 uppercase">
              Consent &amp; Permissions
            </p>
            <div className="mt-1.5 space-y-1 text-xs">
              <p className="flex items-center gap-1.5 text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Recording Consent: Accepted
              </p>
              <p
                className={
                  submission.promotionalConsent
                    ? "text-[#8B5CF6]"
                    : "text-white/50"
                }
              >
                Promotional Use:{" "}
                {submission.promotionalConsent ? "Allowed" : "Internal Only"}
              </p>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-medium tracking-wider text-white/45 uppercase">
              Review Status
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(["pending", "reviewed", "approved"] as ReviewStatus[]).map(
                (status) => {
                  const active = submission.reviewStatus === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      disabled={savingStatus}
                      onClick={() => handleReviewChange(status)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold uppercase transition cursor-pointer ${
                        active
                          ? status === "approved"
                            ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                            : status === "reviewed"
                              ? "border-[#3B82F6] bg-[#3B82F6]/20 text-[#3B82F6]"
                              : "border-amber-400 bg-amber-500/20 text-amber-300"
                          : "border-white/15 bg-white/5 text-white/60 hover:text-white"
                      }`}
                    >
                      {status}
                    </button>
                  );
                }
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Full Combined Video (when submitted as 1 stitched video) */}
      {submission.fullVideo?.driveFileId && (
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold tracking-[0.18em] text-[#3B82F6] uppercase">
                Full Combined Testimonial
              </span>
              <p className="mt-0.5 text-sm font-semibold text-white">
                {submission.fullVideo.fileName}
              </p>
            </div>
            <span className="text-xs text-white/50">
              {formatBytes(submission.fullVideo.fileSize)}
            </span>
          </div>
          <div className="aspect-video max-h-[460px] overflow-hidden rounded-xl border border-white/10 bg-black">
            <video
              src={`/api/admin/videos/${submission.fullVideo.driveFileId}`}
              controls
              preload="metadata"
              playsInline
              className="h-full w-full object-contain"
            />
          </div>
        </Card>
      )}

      {/* Five Video Previews (when individual clips are stored) */}
      <div className="grid gap-6 md:grid-cols-2">
        {TESTIMONIAL_QUESTIONS.map((q) => {
          const video = submission.videos[String(q.number)];
          const hasFile =
            video?.uploadStatus === "uploaded" && Boolean(video.driveFileId);

          return (
            <Card key={q.number} className="p-5">
              <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold tracking-[0.18em] text-[#8B5CF6] uppercase">
                    {q.title}
                  </span>
                  <p className="mt-1 text-xs text-white/65">{q.prompt}</p>
                </div>
                {hasFile && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                )}
              </div>

              <div className="aspect-video overflow-hidden rounded-xl border border-white/10 bg-black">
                {hasFile ? (
                  <video
                    src={`/api/admin/videos/${video.driveFileId}`}
                    controls
                    preload="metadata"
                    playsInline
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center text-white/35">
                    <Film className="h-8 w-8" />
                    <span className="mt-2 text-xs">No video uploaded</span>
                  </div>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-white/50">
                <span>{video?.fileName ?? "—"}</span>
                <span>{formatBytes(video?.fileSize)}</span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminSubmissionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <AdminShell>
      <SubmissionDetailContent id={id} />
    </AdminShell>
  );
}
