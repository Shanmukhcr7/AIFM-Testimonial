import type { PublicSubmissionView } from "@/types/submission";
import { getStoredSessionToken } from "./student-session-client";

const CHUNK_SIZE = 2 * 1024 * 1024; // 2 MB chunks for reliable mobile & Vercel uploads
const MAX_CHUNK_RETRIES = 3;

export interface UploadVideoOptions {
  questionNumber: number;
  blob: Blob;
  mimeType: string;
  onProgress?: (percent: number) => void;
}

export interface UploadVideoResult {
  submission: PublicSubmissionView;
  whatsappUrl?: string | null;
}

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function uploadVideoToDrive({
  questionNumber,
  blob,
  mimeType,
  onProgress,
}: UploadVideoOptions): Promise<UploadVideoResult> {
  const token = getStoredSessionToken();
  const baseHeaders: Record<string, string> = {};
  if (token) {
    baseHeaders["x-aifm-session"] = token;
  }

  onProgress?.(5);

  const initRes = await fetch("/api/videos/upload-init", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...baseHeaders,
    },
    body: JSON.stringify({
      questionNumber,
      mimeType: mimeType || blob.type || "video/webm",
      fileSize: blob.size,
    }),
  });

  if (!initRes.ok) {
    const err = await initRes.json().catch(() => ({}));
    throw new Error(err.error || "Failed to start video upload.");
  }

  const { uploadSessionId } = (await initRes.json()) as {
    uploadSessionId: string;
    fileName: string;
  };

  const totalSize = blob.size;
  let offset = 0;
  let finalSubmission: PublicSubmissionView | null = null;
  let whatsappUrl: string | null | undefined = null;

  while (offset < totalSize) {
    const end = Math.min(offset + CHUNK_SIZE, totalSize);
    const chunk = blob.slice(offset, end);
    const contentRange = `bytes ${offset}-${end - 1}/${totalSize}`;

    let attempt = 0;
    let chunkSuccess = false;
    let lastError: Error | null = null;

    while (attempt < MAX_CHUNK_RETRIES && !chunkSuccess) {
      attempt += 1;
      try {
        const res = await fetch("/api/videos/upload-chunk", {
          method: "PUT",
          headers: {
            ...baseHeaders,
            "x-upload-session-id": uploadSessionId,
            "Content-Range": contentRange,
            "Content-Type": mimeType || "application/octet-stream",
          },
          body: chunk,
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || `Upload failed (HTTP ${res.status})`);
        }

        const data = (await res.json()) as {
          completed: boolean;
          submission?: PublicSubmissionView;
          whatsappUrl?: string | null;
        };

        if (data.completed && data.submission) {
          finalSubmission = data.submission;
          whatsappUrl = data.whatsappUrl;
        }
        chunkSuccess = true;
      } catch (err) {
        lastError = err instanceof Error ? err : new Error("Network error during upload.");
        if (attempt < MAX_CHUNK_RETRIES) {
          await sleep(800 * attempt);
        }
      }
    }

    if (!chunkSuccess) {
      throw lastError ?? new Error("Upload failed after multiple retries.");
    }

    offset = end;
    const percent = Math.min(99, Math.round((offset / totalSize) * 100));
    onProgress?.(percent);
  }

  if (!finalSubmission) {
    throw new Error("Upload finished but server confirmation was not received.");
  }

  onProgress?.(100);
  return { submission: finalSubmission, whatsappUrl };
}
