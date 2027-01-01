"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Loader2,
  Mic,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Square,
  SwitchCamera,
} from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Button } from "@/components/ui/Button";
import { QuestionProgress } from "./QuestionProgress";
import { TESTIMONIAL_QUESTIONS } from "@/lib/constants";
import {
  deleteLocalRecording,
  getLocalRecording,
  saveLocalRecording,
} from "@/lib/indexeddb";
import { fetchStudentApi } from "@/lib/student-session-client";
import { formatDuration } from "@/lib/utils";
import type { PublicSubmissionView } from "@/types/submission";

type RecorderPhase =
  | "initializing"
  | "permission_denied"
  | "unsupported"
  | "ready"
  | "recording"
  | "paused"
  | "preview"
  | "uploading"
  | "upload_error";

function detectSupportedMimeType(): string {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    return "";
  }
  const candidates = [
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/mp4",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return "";
}

export function RecordingStudio() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [submission, setSubmission] = useState<PublicSubmissionView | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const [currentQuestionNum, setCurrentQuestionNum] = useState<number>(1);
  const [phase, setPhase] = useState<RecorderPhase>("initializing");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);

  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedMimeType, setRecordedMimeType] = useState<string>("video/webm");
  const [recordedPreviewUrl, setRecordedPreviewUrl] = useState<string | null>(null);
  const [canPause, setCanPause] = useState<boolean>(false);

  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const playbackVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const currentQuestion =
    TESTIMONIAL_QUESTIONS.find((q) => q.number === currentQuestionNum) ??
    TESTIMONIAL_QUESTIONS[0];

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const revokePreviewUrl = useCallback(() => {
    setRecordedPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadSession() {
      try {
        const res = await fetchStudentApi("/api/submissions/me");
        if (!res.ok) {
          if (res.status === 401) {
            router.replace("/");
            return;
          }
          throw new Error("Unable to load your studio session.");
        }
        const data = await res.json();
        if (cancelled) return;
        const sub = data.submission as PublicSubmissionView;
        if (sub.submissionStatus === "completed") {
          router.replace("/complete");
          return;
        }
        setSubmission(sub);

        const qParam = Number(searchParams.get("q"));
        if (qParam >= 1 && qParam <= 5) {
          setCurrentQuestionNum(qParam);
        } else {
          setCurrentQuestionNum(sub.currentQuestion || 1);
        }
      } catch (err) {
        if (!cancelled) {
          setSessionError(
            err instanceof Error ? err.message : "Failed to load session."
          );
        }
      } finally {
        if (!cancelled) setLoadingSession(false);
      }
    }
    loadSession();
    return () => {
      cancelled = true;
    };
  }, [router, searchParams]);

  const startCamera = useCallback(
    async (overrideFacing?: "user" | "environment", overrideDeviceId?: string) => {
      stopStream();
      setCameraError(null);

      if (
        typeof window === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia ||
        typeof MediaRecorder === "undefined"
      ) {
        setPhase("unsupported");
        setCameraError(
          "Your browser does not support camera video recording. Please open this link in Chrome on Android or Safari on iPhone/Desktop."
        );
        return;
      }

      try {
        const targetFacing = overrideFacing ?? facingMode;
        const videoConstraint: MediaTrackConstraints = overrideDeviceId
          ? { deviceId: { exact: overrideDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : { facingMode: targetFacing, width: { ideal: 1280 }, height: { ideal: 720 } };

        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraint,
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });

        streamRef.current = stream;
        if (liveVideoRef.current) {
          liveVideoRef.current.srcObject = stream;
          await liveVideoRef.current.play().catch(() => {});
        }

        const devices = await navigator.mediaDevices.enumerateDevices();
        const cams = devices.filter((d) => d.kind === "videoinput");
        setVideoDevices(cams);

        const activeVideoTrack = stream.getVideoTracks()[0];
        if (activeVideoTrack) {
          const settings = activeVideoTrack.getSettings();
          if (settings.deviceId) setSelectedDeviceId(settings.deviceId);
        }

        setPhase("ready");
      } catch (err) {
        const name = err instanceof DOMException ? err.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setPhase("permission_denied");
          setCameraError(
            "Camera and microphone access was denied. Please allow permissions in your browser settings and tap Retry."
          );
        } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
          setPhase("permission_denied");
          setCameraError(
            "No camera or microphone was detected on this device."
          );
        } else {
          setPhase("permission_denied");
          setCameraError(
            err instanceof Error
              ? err.message
              : "Could not access your camera and microphone."
          );
        }
      }
    },
    [facingMode, stopStream]
  );

  useEffect(() => {
    if (!submission) return;
    let active = true;

    async function checkLocalOrStartCamera() {
      stopTimer();
      revokePreviewUrl();
      setRecordedBlob(null);
      setUploadError(null);
      setElapsedSeconds(0);

      try {
        const local = await getLocalRecording(
          submission!.submissionId,
          currentQuestionNum
        );
        if (!active) return;

        if (local && local.blob && local.blob.size > 0) {
          const url = URL.createObjectURL(local.blob);
          setRecordedBlob(local.blob);
          setRecordedMimeType(local.mimeType || local.blob.type || "video/webm");
          setRecordedPreviewUrl(url);
          setElapsedSeconds(local.durationSeconds || 0);
          setPhase("preview");
          return;
        }
      } catch {
        // Fall back to camera
      }

      if (active) {
        await startCamera();
      }
    }

    checkLocalOrStartCamera();
    return () => {
      active = false;
    };
  }, [submission, currentQuestionNum, startCamera, stopTimer, revokePreviewUrl]);

  useEffect(() => {
    return () => {
      stopTimer();
      stopStream();
      revokePreviewUrl();
    };
  }, [stopTimer, stopStream, revokePreviewUrl]);

  function handleStartRecording() {
    if (!streamRef.current) return;
    setUploadError(null);
    chunksRef.current = [];

    const mimeType = detectSupportedMimeType();
    const options: MediaRecorderOptions = mimeType ? { mimeType } : {};

    try {
      const recorder = new MediaRecorder(streamRef.current, options);
      mediaRecorderRef.current = recorder;
      setCanPause(typeof recorder.pause === "function");

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        stopTimer();
        const actualMime =
          recorder.mimeType || mimeType || chunksRef.current[0]?.type || "video/webm";
        const blob = new Blob(chunksRef.current, { type: actualMime });
        chunksRef.current = [];

        if (blob.size === 0) {
          setCameraError("Recording was empty. Please try recording again.");
          await startCamera();
          return;
        }

        const url = URL.createObjectURL(blob);
        setRecordedBlob(blob);
        setRecordedMimeType(actualMime);
        setRecordedPreviewUrl(url);
        stopStream();
        setPhase("preview");

        if (submission) {
          await saveLocalRecording(
            submission.submissionId,
            currentQuestionNum,
            blob,
            actualMime,
            elapsedSeconds
          ).catch(() => {});
        }
      };

      recorder.start(1000);
      setElapsedSeconds(0);
      setPhase("recording");
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      setCameraError(
        err instanceof Error ? err.message : "Failed to start recording."
      );
    }
  }

  function handlePauseRecording() {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state === "recording") {
      rec.pause();
      stopTimer();
      setPhase("paused");
    }
  }

  function handleResumeRecording() {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state === "paused") {
      rec.resume();
      setPhase("recording");
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    }
  }

  function handleStopRecording() {
    const rec = mediaRecorderRef.current;
    if (rec && (rec.state === "recording" || rec.state === "paused")) {
      rec.stop();
    }
  }

  async function handleRetake() {
    if (submission) {
      await deleteLocalRecording(submission.submissionId, currentQuestionNum);
    }
    revokePreviewUrl();
    setRecordedBlob(null);
    setUploadError(null);
    setElapsedSeconds(0);
    await startCamera();
  }

  async function handleSwitchCamera() {
    if (videoDevices.length > 1 && selectedDeviceId) {
      const idx = videoDevices.findIndex((d) => d.deviceId === selectedDeviceId);
      const next = videoDevices[(idx + 1) % videoDevices.length];
      await startCamera(undefined, next.deviceId);
    } else {
      const nextFacing = facingMode === "user" ? "environment" : "user";
      setFacingMode(nextFacing);
      await startCamera(nextFacing);
    }
  }

  async function handleSaveAndContinue() {
    if (!recordedBlob || !submission) return;
    setUploadError(null);
    setPhase("uploading");

    try {
      await saveLocalRecording(
        submission.submissionId,
        currentQuestionNum,
        recordedBlob,
        recordedMimeType,
        elapsedSeconds
      );

      const res = await fetchStudentApi("/api/submissions/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recordedQuestion: {
            questionNumber: currentQuestionNum,
            mimeType: recordedMimeType || recordedBlob.type || "video/webm",
            fileSize: recordedBlob.size,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save recording progress.");
      }

      if (data.submission) {
        setSubmission(data.submission);
      }

      revokePreviewUrl();
      setRecordedBlob(null);

      if (currentQuestionNum < 5) {
        setCurrentQuestionNum((q) => q + 1);
      } else {
        router.push("/review");
      }
    } catch (err) {
      setPhase("upload_error");
      setUploadError(
        err instanceof Error
          ? err.message
          : "Could not save your recording locally. Please retry."
      );
    }
  }

  async function handleSelectQuestion(qNum: number) {
    if (phase === "recording" || phase === "paused" || phase === "uploading") {
      return;
    }
    setCurrentQuestionNum(qNum);
    await fetchStudentApi("/api/submissions/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentQuestion: qNum }),
    }).catch(() => {});
  }

  if (loadingSession) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#08090D] text-white">
        <Loader2 className="h-8 w-8 animate-spin text-[#3B82F6]" />
        <p className="mt-3 text-sm text-white/60">Preparing your AIFM Studio...</p>
      </div>
    );
  }

  if (sessionError || !submission) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#08090D] px-4 text-center text-white">
        <AlertTriangle className="h-10 w-10 text-amber-400" />
        <h1 className="mt-4 text-xl font-bold">Session Unavailable</h1>
        <p className="mt-2 max-w-md text-sm text-white/65">
          {sessionError || "Please enter your details to begin recording."}
        </p>
        <Link href="/" className="mt-6">
          <Button>Go to Student Details</Button>
        </Link>
      </div>
    );
  }

  const allFiveReady = [1, 2, 3, 4, 5].every((n) => {
    const st = submission.videos[String(n)]?.uploadStatus;
    return st === "recorded" || st === "uploaded";
  });
  const currentAlreadySaved =
    submission.videos[String(currentQuestionNum)]?.uploadStatus === "recorded" ||
    submission.videos[String(currentQuestionNum)]?.uploadStatus === "uploaded";

  return (
    <div className="flex min-h-dvh flex-col bg-[#08090D] text-white">
      <Navbar
        rightSlot={
          <div className="flex items-center gap-2.5 text-xs">
            <span className="hidden rounded-lg border border-white/10 bg-[#171B3A]/70 px-2.5 py-1 font-mono text-white/75 sm:inline">
              {submission.submissionId}
            </span>
            {allFiveReady && (
              <Link
                href="/review"
                className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] px-3 py-1.5 font-semibold text-white shadow-md shadow-[#3B82F6]/20 hover:brightness-110"
              >
                Review All
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        }
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between gap-3 px-3 py-3 sm:gap-5 sm:px-6 sm:py-6">
        {/* Top Progress Bar */}
        <QuestionProgress
          currentQuestion={currentQuestionNum}
          videos={submission.videos}
          onSelectQuestion={handleSelectQuestion}
          disabled={
            phase === "recording" || phase === "paused" || phase === "uploading"
          }
        />

        {/* Studio Workspace: Side-by-side on PC, Compact Stacked on Mobile */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestion.number}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="grid flex-1 items-center gap-3 lg:grid-cols-12 lg:gap-8"
          >
            {/* LEFT: Teleprompter Question Card (Always readable without scrolling) */}
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#12162D] via-[#0D1020] to-[#08090D] p-4 shadow-2xl sm:p-6 lg:col-span-6 lg:p-8">
              <div className="pointer-events-none absolute -top-20 -right-20 h-44 w-44 rounded-full bg-[#3B82F6]/10 blur-3xl" />

              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.18em] text-[#A78BFA] uppercase sm:text-xs">
                  <Sparkles className="h-3 w-3" />
                  {currentQuestion.title}
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] text-white/60 sm:text-xs">
                  {currentQuestion.recommendedDuration}
                </span>
              </div>

              <h1 className="mt-2.5 text-base font-medium leading-snug text-white sm:mt-4 sm:text-xl lg:text-2xl lg:leading-relaxed">
                {currentQuestion.prompt}
              </h1>

              <p className="mt-1.5 text-xs leading-relaxed text-white/55 sm:mt-3 sm:text-sm">
                {currentQuestion.hint}
              </p>

              {currentAlreadySaved && phase === "ready" && (
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-300 sm:text-xs">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Take saved. Recording again will replace it.</span>
                </div>
              )}

              {/* Desktop Quick Nav inside Teleprompter */}
              <div className="mt-6 hidden items-center justify-between border-t border-white/10 pt-4 text-xs lg:flex">
                <button
                  type="button"
                  disabled={
                    currentQuestionNum === 1 ||
                    phase === "recording" ||
                    phase === "paused" ||
                    phase === "uploading"
                  }
                  onClick={() => handleSelectQuestion(currentQuestionNum - 1)}
                  className="inline-flex items-center gap-1.5 text-white/60 transition hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Previous Question
                </button>
                <span className="flex items-center gap-1.5 text-white/45">
                  <Mic className="h-3.5 w-3.5 text-[#3B82F6]" />
                  Speak naturally at eye level
                </span>
              </div>
            </div>

            {/* RIGHT: Compact Director Camera Monitor + Controls */}
            <div className="flex flex-col items-center gap-3 lg:col-span-6">
              {/* Compact Viewfinder Frame */}
              <div className="relative w-full max-w-[340px] overflow-hidden rounded-2xl border border-[#3B82F6]/30 bg-black shadow-[0_0_40px_rgba(59,130,246,0.12)] aspect-video sm:max-w-[460px]">
                {/* Cinema Viewfinder Corner Reticles */}
                <span className="pointer-events-none absolute top-2 left-2 z-10 h-3 w-3 border-t-2 border-l-2 border-[#3B82F6]/80 rounded-tl-sm" />
                <span className="pointer-events-none absolute top-2 right-2 z-10 h-3 w-3 border-t-2 border-r-2 border-[#3B82F6]/80 rounded-tr-sm" />
                <span className="pointer-events-none absolute bottom-2 left-2 z-10 h-3 w-3 border-b-2 border-l-2 border-[#8B5CF6]/80 rounded-bl-sm" />
                <span className="pointer-events-none absolute bottom-2 right-2 z-10 h-3 w-3 border-b-2 border-r-2 border-[#8B5CF6]/80 rounded-br-sm" />

                {(phase === "initializing" ||
                  phase === "ready" ||
                  phase === "recording" ||
                  phase === "paused") && (
                  <video
                    ref={liveVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className={`h-full w-full object-cover ${
                      facingMode === "user" ? "-scale-x-100" : ""
                    }`}
                  />
                )}

                {(phase === "preview" ||
                  phase === "uploading" ||
                  phase === "upload_error") &&
                  recordedPreviewUrl && (
                    <video
                      ref={playbackVideoRef}
                      src={recordedPreviewUrl}
                      controls={phase !== "uploading"}
                      playsInline
                      className="h-full w-full object-contain bg-black"
                    />
                  )}

                {(phase === "permission_denied" || phase === "unsupported") && (
                  <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
                    <Camera className="h-7 w-7 text-amber-400" />
                    <p className="mt-2 max-w-xs text-xs text-white/80">
                      {cameraError}
                    </p>
                    {phase === "permission_denied" && (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="mt-3"
                        onClick={() => startCamera()}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Retry Camera
                      </Button>
                    )}
                  </div>
                )}

                {/* HUD Top Overlay */}
                <div className="pointer-events-none absolute top-3 right-3 left-3 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-semibold tracking-wider backdrop-blur-md">
                    {phase === "recording" && (
                      <>
                        <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                        <span className="text-red-300">REC</span>
                      </>
                    )}
                    {phase === "paused" && (
                      <>
                        <span className="h-2 w-2 rounded-full bg-amber-400" />
                        <span className="text-amber-300">PAUSED</span>
                      </>
                    )}
                    {phase === "ready" && (
                      <>
                        <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        <span className="text-white/85">STANDBY</span>
                      </>
                    )}
                    {phase === "preview" && (
                      <span className="text-[#3B82F6]">PREVIEW</span>
                    )}
                    {phase === "uploading" && (
                      <span className="text-[#8B5CF6]">SAVING...</span>
                    )}
                  </div>

                  <div className="rounded-full bg-black/75 px-2.5 py-1 font-mono text-[11px] font-semibold text-white backdrop-blur-md">
                    {formatDuration(elapsedSeconds)}
                  </div>
                </div>

                {/* Camera Flip */}
                {phase === "ready" && (
                  <button
                    type="button"
                    onClick={handleSwitchCamera}
                    aria-label="Switch camera"
                    className="absolute right-3 bottom-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/75 text-white backdrop-blur-md transition hover:bg-[#3B82F6]"
                  >
                    <SwitchCamera className="h-3.5 w-3.5" />
                  </button>
                )}

                {phase === "uploading" && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm">
                    <Loader2 className="h-7 w-7 animate-spin text-[#3B82F6]" />
                    <p className="mt-2 text-xs font-medium text-white">
                      Saving Question 0{currentQuestionNum}...
                    </p>
                  </div>
                )}
              </div>

              {uploadError && (
                <div
                  role="alert"
                  className="flex w-full max-w-[460px] items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-200"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* Tactile Studio Controls */}
              <div className="flex w-full max-w-[460px] items-center justify-center gap-2.5">
                {phase === "ready" && (
                  <Button
                    size="lg"
                    onClick={handleStartRecording}
                    className="h-12 w-full rounded-xl font-semibold shadow-lg shadow-[#3B82F6]/25"
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-red-400 ring-2 ring-red-400/30" />
                    START RECORDING
                  </Button>
                )}

                {phase === "recording" && (
                  <>
                    {canPause && (
                      <Button
                        variant="secondary"
                        size="lg"
                        onClick={handlePauseRecording}
                        className="h-12 flex-1"
                      >
                        <Pause className="h-4 w-4" />
                        PAUSE
                      </Button>
                    )}
                    <Button
                      variant="danger"
                      size="lg"
                      onClick={handleStopRecording}
                      className="h-12 flex-1"
                    >
                      <Square className="h-4 w-4 fill-current" />
                      STOP
                    </Button>
                  </>
                )}

                {phase === "paused" && (
                  <>
                    <Button
                      variant="secondary"
                      size="lg"
                      onClick={handleResumeRecording}
                      className="h-12 flex-1"
                    >
                      <Play className="h-4 w-4" />
                      RESUME
                    </Button>
                    <Button
                      variant="danger"
                      size="lg"
                      onClick={handleStopRecording}
                      className="h-12 flex-1"
                    >
                      <Square className="h-4 w-4 fill-current" />
                      STOP
                    </Button>
                  </>
                )}

                {(phase === "preview" || phase === "upload_error") && (
                  <>
                    <Button
                      variant="outline"
                      size="lg"
                      onClick={handleRetake}
                      className="h-12 flex-1"
                    >
                      <RotateCcw className="h-4 w-4" />
                      RETAKE
                    </Button>
                    <Button
                      size="lg"
                      onClick={handleSaveAndContinue}
                      className="h-12 flex-[1.5]"
                    >
                      {currentQuestionNum === 5 ? "REVIEW ALL 5" : "SAVE & NEXT"}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </>
                )}
              </div>

              {/* Mobile Prev/Next Quick Link */}
              <div className="flex w-full max-w-[460px] items-center justify-between px-1 text-xs lg:hidden">
                <button
                  type="button"
                  disabled={
                    currentQuestionNum === 1 ||
                    phase === "recording" ||
                    phase === "paused" ||
                    phase === "uploading"
                  }
                  onClick={() => handleSelectQuestion(currentQuestionNum - 1)}
                  className="inline-flex items-center gap-1 text-white/55 hover:text-white disabled:opacity-30"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                {currentAlreadySaved && currentQuestionNum < 5 && (
                  <button
                    type="button"
                    disabled={
                      phase === "recording" ||
                      phase === "paused" ||
                      phase === "uploading"
                    }
                    onClick={() => handleSelectQuestion(currentQuestionNum + 1)}
                    className="inline-flex items-center gap-1 text-[#3B82F6]"
                  >
                    Next Question
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
