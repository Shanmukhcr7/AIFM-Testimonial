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
  Square,
  SwitchCamera,
  UploadCloud,
} from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Card } from "@/components/ui/Card";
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
  const [uploadProgress, setUploadProgress] = useState<number>(0);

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

  // Load student session from backend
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

  // Initialize camera & microphone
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

        // Enumerate cameras for switching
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
            "No camera or microphone was detected on this device. Please connect a camera and microphone to record."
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

  // Check IndexedDB for unsaved/un-uploaded recording for current question
  useEffect(() => {
    if (!submission) return;
    let active = true;

    async function checkLocalOrStartCamera() {
      stopTimer();
      revokePreviewUrl();
      setRecordedBlob(null);
      setUploadError(null);
      setUploadProgress(0);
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
        // Ignore IndexedDB read error and fall back to camera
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

  // Cleanup on unmount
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
    setUploadProgress(50);
    setPhase("uploading");

    try {
      // Save recording locally in IndexedDB; all 5 videos upload together on final submit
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

      setUploadProgress(100);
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

  const allFiveUploaded = [1, 2, 3, 4, 5].every((n) => {
    const st = submission.videos[String(n)]?.uploadStatus;
    return st === "recorded" || st === "uploaded";
  });
  const currentAlreadyUploaded =
    submission.videos[String(currentQuestionNum)]?.uploadStatus === "recorded" ||
    submission.videos[String(currentQuestionNum)]?.uploadStatus === "uploaded";

  return (
    <div className="flex min-h-screen flex-col bg-[#08090D]">
      <Navbar
        rightSlot={
          <div className="flex items-center gap-3 text-xs">
            <span className="hidden rounded-lg border border-white/10 bg-[#171B3A]/60 px-2.5 py-1 text-white/80 sm:inline">
              {submission.submissionId}
            </span>
            {allFiveUploaded && (
              <Link
                href="/review"
                className="inline-flex items-center gap-1 rounded-lg bg-[#3B82F6] px-3 py-1.5 font-semibold text-white hover:brightness-110"
              >
                Review All
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        }
      />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 px-3 py-4 sm:gap-6 sm:px-6 sm:py-8">
        {/* Progress Header */}
        <QuestionProgress
          currentQuestion={currentQuestionNum}
          videos={submission.videos}
          onSelectQuestion={handleSelectQuestion}
          disabled={
            phase === "recording" || phase === "paused" || phase === "uploading"
          }
        />

        {/* Question Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestion.number}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            <Card className="p-4 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold tracking-[0.18em] text-[#8B5CF6] uppercase sm:text-xs">
                  {currentQuestion.title}
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-white/65">
                  {currentQuestion.recommendedDuration}
                </span>
              </div>

              <h1 className="mt-2.5 text-base font-medium leading-snug text-white sm:mt-3 sm:text-2xl">
                {currentQuestion.prompt}
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-white/60 sm:mt-2 sm:text-sm">
                {currentQuestion.hint}
              </p>

              {currentAlreadyUploaded && phase === "ready" && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    This question is already recorded. Recording a new
                    take will replace it when saved.
                  </span>
                </div>
              )}

              {/* Camera / Playback Stage */}
              <div className="relative mt-4 overflow-hidden rounded-2xl border border-white/15 bg-black aspect-[3/4] max-h-[54vh] sm:mt-5 sm:aspect-video sm:max-h-none">
                {/* Live Camera Feed */}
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

                {/* Recorded Playback */}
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

                {/* Permission / Unsupported Overlay */}
                {(phase === "permission_denied" || phase === "unsupported") && (
                  <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/15 text-amber-400">
                      <Camera className="h-6 w-6" />
                    </div>
                    <p className="mt-4 max-w-md text-sm text-white/85">
                      {cameraError}
                    </p>
                    {phase === "permission_denied" && (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="mt-4"
                        onClick={() => startCamera()}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Retry Camera Access
                      </Button>
                    )}
                  </div>
                )}

                {/* Top Overlay: Recording Indicator & Timer */}
                <div className="pointer-events-none absolute top-3 right-3 left-3 flex items-center justify-between">
                  <div className="flex items-center gap-2 rounded-full bg-black/70 px-3 py-1.5 text-xs font-medium backdrop-blur-md">
                    {phase === "recording" && (
                      <>
                        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
                        <span className="text-red-300">REC</span>
                      </>
                    )}
                    {phase === "paused" && (
                      <>
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                        <span className="text-amber-300">PAUSED</span>
                      </>
                    )}
                    {phase === "ready" && (
                      <>
                        <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        <span className="text-white/85">LIVE PREVIEW</span>
                      </>
                    )}
                    {phase === "preview" && (
                      <span className="text-[#3B82F6]">PREVIEW TAKE</span>
                    )}
                    {phase === "uploading" && (
                      <span className="text-[#8B5CF6]">UPLOADING...</span>
                    )}
                  </div>

                  <div className="rounded-full bg-black/70 px-3 py-1.5 font-mono text-xs font-semibold text-white backdrop-blur-md">
                    {formatDuration(elapsedSeconds)}
                  </div>
                </div>

                {/* Camera Switch Button (when ready) */}
                {phase === "ready" && (
                  <button
                    type="button"
                    onClick={handleSwitchCamera}
                    aria-label="Switch camera"
                    className="absolute right-3 bottom-3 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white backdrop-blur-md transition hover:bg-[#3B82F6]"
                  >
                    <SwitchCamera className="h-4 w-4" />
                  </button>
                )}

                {/* Upload Progress Overlay */}
                {phase === "uploading" && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 p-6 text-center backdrop-blur-sm">
                    <UploadCloud className="h-10 w-10 animate-bounce text-[#3B82F6]" />
                    <p className="mt-3 text-sm font-semibold text-white">
                      Saving Question 0{currentQuestionNum}...
                    </p>
                    <div className="mt-4 h-2 w-full max-w-xs overflow-hidden rounded-full bg-white/15">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                    <p className="mt-2 font-mono text-xs text-white/70">
                      {uploadProgress}%
                    </p>
                  </div>
                )}
              </div>

              {/* Upload Error Banner */}
              {uploadError && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-200 sm:text-sm"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* Controls Bar — sticky on mobile for easy thumb reach */}
              <div className="sticky bottom-2 z-20 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0F1222]/95 p-3 backdrop-blur-md sm:static sm:mt-6 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
                <div className="flex items-center gap-2 text-xs text-white/55">
                  <Mic className="h-3.5 w-3.5 text-[#3B82F6]" />
                  <span>
                    {phase === "ready" && "Press Start Recording when you are ready."}
                    {phase === "recording" && "Recording in progress..."}
                    {phase === "paused" && "Recording paused."}
                    {phase === "preview" &&
                      "Review your take, then Save & Continue."}
                    {phase === "uploading" && "Do not close this tab while uploading."}
                    {phase === "upload_error" &&
                      "Your recording is preserved locally. Retry upload."}
                  </span>
                </div>

                <div className="flex w-full flex-wrap items-center justify-end gap-3 sm:w-auto">
                  {phase === "ready" && (
                    <Button
                      size="lg"
                      onClick={handleStartRecording}
                      className="w-full sm:w-auto"
                    >
                      <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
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
                        >
                          <Pause className="h-4 w-4" />
                          PAUSE
                        </Button>
                      )}
                      <Button
                        variant="danger"
                        size="lg"
                        onClick={handleStopRecording}
                        className="flex-1 sm:flex-initial"
                      >
                        <Square className="h-4 w-4 fill-current" />
                        STOP RECORDING
                      </Button>
                    </>
                  )}

                  {phase === "paused" && (
                    <>
                      <Button
                        variant="secondary"
                        size="lg"
                        onClick={handleResumeRecording}
                      >
                        <Play className="h-4 w-4" />
                        RESUME
                      </Button>
                      <Button
                        variant="danger"
                        size="lg"
                        onClick={handleStopRecording}
                      >
                        <Square className="h-4 w-4 fill-current" />
                        STOP RECORDING
                      </Button>
                    </>
                  )}

                  {(phase === "preview" || phase === "upload_error") && (
                    <>
                      <Button
                        variant="outline"
                        size="lg"
                        onClick={handleRetake}
                      >
                        <RotateCcw className="h-4 w-4" />
                        RETAKE
                      </Button>
                      <Button
                        size="lg"
                        onClick={handleSaveAndContinue}
                        className="flex-1 sm:flex-initial"
                      >
                        <UploadCloud className="h-4 w-4" />
                        {phase === "upload_error"
                          ? "RETRY UPLOAD"
                          : currentQuestionNum === 5
                            ? "SAVE & REVIEW ALL"
                            : "SAVE AND CONTINUE"}
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {/* Bottom Navigation */}
              <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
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

                {currentAlreadyUploaded && currentQuestionNum < 5 && (
                  <button
                    type="button"
                    disabled={
                      phase === "recording" ||
                      phase === "paused" ||
                      phase === "uploading"
                    }
                    onClick={() => handleSelectQuestion(currentQuestionNum + 1)}
                    className="inline-flex items-center gap-1.5 text-[#3B82F6] transition hover:underline cursor-pointer"
                  >
                    Skip to Next Saved Question
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </Card>
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
