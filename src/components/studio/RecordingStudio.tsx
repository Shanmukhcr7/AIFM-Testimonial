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
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  Square,
} from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Button } from "@/components/ui/Button";
import { QuestionProgress } from "./QuestionProgress";
import { TESTIMONIAL_QUESTIONS } from "@/lib/constants";
import {
  clearSubmissionRecordings,
  deleteLocalRecording,
  getLocalRecording,
  saveLocalRecording,
} from "@/lib/indexeddb";
import { fetchStudentApi } from "@/lib/student-session-client";
import { preloadFFmpeg, stitchVideosIntoOne } from "@/lib/video-stitcher";
import { uploadVideoToDrive } from "@/lib/video-uploader";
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
  | "submitting"
  | "save_error";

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
  const [saveError, setSaveError] = useState<string | null>(null);
  const [submitText, setSubmitText] = useState<string>("");
  const [submitPercent, setSubmitPercent] = useState<number>(0);

  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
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

  const attachLiveStream = useCallback((el: HTMLVideoElement | null) => {
    liveVideoRef.current = el;
    if (el && streamRef.current && el.srcObject !== streamRef.current) {
      el.srcObject = streamRef.current;
      el.play().catch(() => {});
    }
  }, []);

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
    preloadFFmpeg();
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

        let firstUnrecorded = 1;
        for (let q = 1; q <= 5; q++) {
          const rec = await getLocalRecording(sub.submissionId, q).catch(() => null);
          if (rec && rec.blob && rec.blob.size > 0) {
            sub.videos[String(q)].uploadStatus = "recorded";
            sub.videos[String(q)].fileSize = rec.blob.size;
            sub.videos[String(q)].mimeType = rec.mimeType;
            if (firstUnrecorded === q) firstUnrecorded = Math.min(5, q + 1);
          }
        }

        setSubmission(sub);

        const qParam = Number(searchParams.get("q"));
        if (qParam >= 1 && qParam <= 5) {
          setCurrentQuestionNum(qParam);
        } else {
          setCurrentQuestionNum(firstUnrecorded);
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

  const startCamera = useCallback(async () => {
    if (
      streamRef.current &&
      streamRef.current.getTracks().some((t) => t.readyState === "live")
    ) {
      if (liveVideoRef.current && liveVideoRef.current.srcObject !== streamRef.current) {
        liveVideoRef.current.srcObject = streamRef.current;
        await liveVideoRef.current.play().catch(() => {});
      }
      setPhase("ready");
      return;
    }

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
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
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
        setCameraError("No camera or microphone was detected on this device.");
      } else {
        setPhase("permission_denied");
        setCameraError(
          err instanceof Error
            ? err.message
            : "Could not access your camera and microphone."
        );
      }
    }
  }, [stopStream]);

  const submissionId = submission?.submissionId;

  useEffect(() => {
    if (!submissionId) return;
    let active = true;

    async function checkLocalOrStartCamera() {
      stopTimer();
      revokePreviewUrl();
      setRecordedBlob(null);
      setSaveError(null);
      setElapsedSeconds(0);

      try {
        const local = await getLocalRecording(submissionId!, currentQuestionNum);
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
  }, [submissionId, currentQuestionNum, startCamera, stopTimer, revokePreviewUrl]);

  useEffect(() => {
    if (
      (phase === "ready" || phase === "recording" || phase === "paused") &&
      liveVideoRef.current &&
      streamRef.current
    ) {
      if (liveVideoRef.current.srcObject !== streamRef.current) {
        liveVideoRef.current.srcObject = streamRef.current;
      }
      liveVideoRef.current.play().catch(() => {});
    }
  }, [phase, currentQuestionNum]);

  useEffect(() => {
    return () => {
      stopTimer();
      stopStream();
      revokePreviewUrl();
    };
  }, [stopTimer, stopStream, revokePreviewUrl]);

  function handleStartRecording() {
    if (!streamRef.current) return;
    setSaveError(null);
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
    setSaveError(null);
    setElapsedSeconds(0);
    await startCamera();
  }

  async function handleSaveAndContinue() {
    if (!recordedBlob || !submission) return;
    setSaveError(null);

    try {
      await saveLocalRecording(
        submission.submissionId,
        currentQuestionNum,
        recordedBlob,
        recordedMimeType,
        elapsedSeconds
      );

      setSubmission((prev) => {
        if (!prev) return prev;
        const nextVideos = { ...prev.videos };
        nextVideos[String(currentQuestionNum)] = {
          ...nextVideos[String(currentQuestionNum)],
          uploadStatus: "recorded",
          fileSize: recordedBlob.size,
          mimeType: recordedMimeType || recordedBlob.type || "video/webm",
        };
        return { ...prev, videos: nextVideos };
      });

      if (currentQuestionNum < 5) {
        revokePreviewUrl();
        setRecordedBlob(null);
        setCurrentQuestionNum((q) => q + 1);
        return;
      }

      // Question 5 completed -> directly combine all 5 videos and submit!
      setPhase("submitting");
      setSubmitText("Combining your five recordings...");
      setSubmitPercent(15);

      const blobs: Blob[] = [];
      for (let q = 1; q <= 5; q++) {
        if (q === 5) {
          blobs.push(recordedBlob);
        } else {
          const rec = await getLocalRecording(submission.submissionId, q);
          if (!rec || !rec.blob) {
            throw new Error(`Question 0${q} recording is missing. Please record Question 0${q}.`);
          }
          blobs.push(rec.blob);
        }
      }

      const stitched = await stitchVideosIntoOne(blobs, recordedMimeType);

      setSubmitText("Saving your complete story...");
      setSubmitPercent(35);

      const result = await uploadVideoToDrive({
        questionNumber: 0,
        blob: stitched.blob,
        mimeType: stitched.mimeType,
        onProgress: (p) => {
          setSubmitPercent(Math.min(100, 35 + Math.round(p * 0.65)));
        },
      });

      stopStream();
      await clearSubmissionRecordings(submission.submissionId);

      if (result.whatsappUrl && typeof window !== "undefined") {
        window.sessionStorage.setItem("aifm_whatsapp_url", result.whatsappUrl);
      }

      router.push("/complete");
    } catch (err) {
      setPhase("save_error");
      setSaveError(
        err instanceof Error
          ? err.message
          : "Could not submit your testimonial. Please retry."
      );
    }
  }

  function handleSelectQuestion(qNum: number) {
    if (phase === "recording" || phase === "paused" || phase === "submitting") {
      return;
    }
    setCurrentQuestionNum(qNum);
  }

  if (loadingSession) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center bg-white text-[#172033]">
        <Loader2 className="h-7 w-7 animate-spin text-[#5277E8]" />
        <p className="mt-3 text-sm text-[#64748B]">Preparing your studio...</p>
      </div>
    );
  }

  if (sessionError || !submission) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center bg-white px-4 text-center text-[#172033]">
        <AlertTriangle className="h-9 w-9 text-amber-500" />
        <h1 className="mt-4 text-lg font-semibold">Session Unavailable</h1>
        <p className="mt-2 max-w-md text-sm text-[#64748B]">
          {sessionError || "Please enter your details to begin recording."}
        </p>
        <Link href="/" className="mt-6">
          <Button>Enter Your Details</Button>
        </Link>
      </div>
    );
  }

  const statusLabel =
    phase === "recording"
      ? "Recording"
      : phase === "paused"
        ? "Paused"
        : phase === "preview"
          ? "Recorded"
          : phase === "submitting"
            ? "Submitting..."
            : "Ready";

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-white text-[#172033]">
      <Navbar
        rightSlot={
          <Link
            href="/"
            className="text-xs font-medium text-[#64748B] transition-colors hover:text-[#172033]"
          >
            Save &amp; Exit
          </Link>
        }
      />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-between overflow-hidden px-4 py-3 sm:px-6 sm:py-5">
        {/* TOP: Compact Progress */}
        <QuestionProgress
          currentQuestion={currentQuestionNum}
          videos={submission.videos}
          onSelectQuestion={handleSelectQuestion}
          disabled={
            phase === "recording" || phase === "paused" || phase === "submitting"
          }
        />

        {/* CENTRE: Short Question + Compact Camera (Zero Scroll) */}
        <div className="flex min-h-0 flex-1 flex-col justify-center gap-3 py-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentQuestion.number}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="space-y-1 text-center"
            >
              <p className="text-[11px] font-medium tracking-[0.14em] text-[#5277E8] uppercase">
                {currentQuestion.title} · {currentQuestion.recommendedDuration}
              </p>
              <h1 className="mx-auto max-w-xl text-base font-medium leading-snug text-[#172033] sm:text-xl">
                &ldquo;{currentQuestion.prompt}&rdquo;
              </h1>
            </motion.div>
          </AnimatePresence>

          {/* Compact 16:9 Camera Box */}
          <div className="relative mx-auto w-full max-w-[300px] sm:max-w-[380px] overflow-hidden rounded-2xl border border-[#E9EDF3] bg-[#F8FAFC] shadow-[0_4px_20px_rgba(23,32,51,0.06)] aspect-video">
            <video
              ref={attachLiveStream}
              autoPlay
              muted
              playsInline
              className={`h-full w-full -scale-x-100 object-cover ${
                phase === "initializing" ||
                phase === "ready" ||
                phase === "recording" ||
                phase === "paused"
                  ? "block"
                  : "hidden"
              }`}
            />

            {(phase === "preview" ||
              phase === "submitting" ||
              phase === "save_error") &&
              recordedPreviewUrl && (
                <video
                  ref={playbackVideoRef}
                  src={recordedPreviewUrl}
                  controls={phase !== "submitting"}
                  playsInline
                  className="h-full w-full object-contain bg-black"
                />
              )}

            {(phase === "permission_denied" || phase === "unsupported") && (
              <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF0FF] text-[#5277E8]">
                  <Camera className="h-5 w-5" />
                </div>
                <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#64748B]">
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

            {/* Status & Timer */}
            <div className="pointer-events-none absolute top-2.5 right-2.5 left-2.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-[#172033] shadow-xs backdrop-blur-xs">
                {phase === "recording" && (
                  <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                )}
                {phase === "preview" && (
                  <CheckCircle2 className="h-3 w-3 text-[#16A36A]" />
                )}
                {statusLabel}
              </span>

              <span className="rounded-full bg-white/90 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#172033] shadow-xs backdrop-blur-xs">
                {formatDuration(elapsedSeconds)}
              </span>
            </div>

            {phase === "submitting" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/92 px-6 text-center backdrop-blur-xs">
                <Loader2 className="h-7 w-7 animate-spin text-[#5277E8]" />
                <p className="mt-2.5 text-xs font-medium text-[#172033]">
                  {submitText}
                </p>
                <div className="mt-3 h-1.5 w-full max-w-[200px] overflow-hidden rounded-full bg-[#E9EDF3]">
                  <div
                    className="h-full rounded-full bg-[#5277E8] transition-all duration-300"
                    style={{ width: `${submitPercent}%` }}
                  />
                </div>
                <p className="mt-1.5 font-mono text-[11px] text-[#64748B]">
                  {submitPercent}%
                </p>
              </div>
            )}
          </div>

          {saveError && (
            <div
              role="alert"
              className="mx-auto flex w-full max-w-md items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-700"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-500" />
              <span>{saveError}</span>
            </div>
          )}
        </div>

        {/* BOTTOM: Controls Always Visible Without Scrolling */}
        <div className="flex flex-col items-center gap-2.5 border-t border-[#E9EDF3] pt-3 pb-1">
          {phase === "ready" && (
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={handleStartRecording}
                aria-label="Start Recording"
                className="group flex h-14 w-14 items-center justify-center rounded-full border-4 border-[#EAF0FF] bg-[#5277E8] text-white shadow-sm transition-all duration-200 hover:bg-[#4366D6] hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
              >
                <span className="h-4.5 w-4.5 rounded-full bg-white transition-transform group-hover:scale-95" />
              </button>
              <span className="text-[11px] font-medium tracking-wide text-[#64748B]">
                START RECORDING
              </span>
            </div>
          )}

          {phase === "recording" && (
            <div className="flex items-center gap-3">
              {canPause && (
                <Button variant="outline" size="md" onClick={handlePauseRecording}>
                  <Pause className="h-4 w-4" />
                  PAUSE
                </Button>
              )}
              <Button variant="danger" size="md" onClick={handleStopRecording}>
                <Square className="h-4 w-4 fill-current" />
                STOP RECORDING
              </Button>
            </div>
          )}

          {phase === "paused" && (
            <div className="flex items-center gap-3">
              <Button variant="outline" size="md" onClick={handleResumeRecording}>
                <Play className="h-4 w-4" />
                RESUME
              </Button>
              <Button variant="danger" size="md" onClick={handleStopRecording}>
                <Square className="h-4 w-4 fill-current" />
                STOP RECORDING
              </Button>
            </div>
          )}

          {(phase === "preview" || phase === "save_error") && (
            <div className="flex w-full max-w-md items-center gap-2.5">
              <Button
                variant="outline"
                size="md"
                onClick={handleRetake}
                className="flex-1"
              >
                <RotateCcw className="h-4 w-4" />
                RETAKE
              </Button>
              <Button
                size="md"
                onClick={handleSaveAndContinue}
                className="flex-[1.5]"
              >
                {currentQuestionNum === 5 ? (
                  <>
                    <Send className="h-4 w-4" />
                    SUBMIT STORY
                  </>
                ) : (
                  <>
                    SAVE &amp; NEXT
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          )}

          <div className="flex w-full items-center justify-between text-[11px] text-[#64748B]">
            <button
              type="button"
              disabled={
                currentQuestionNum === 1 ||
                phase === "recording" ||
                phase === "paused" ||
                phase === "submitting"
              }
              onClick={() => handleSelectQuestion(currentQuestionNum - 1)}
              className="inline-flex items-center gap-1 transition hover:text-[#172033] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              <ArrowLeft className="h-3 w-3" />
              Previous
            </button>
            <span className="text-[#94A3B8]">{submission.submissionId}</span>
          </div>
        </div>
      </main>
    </div>
  );
}
