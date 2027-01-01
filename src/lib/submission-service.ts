import { mutateDb, readDb } from "./local-db";
import { TESTIMONIAL_QUESTIONS } from "./constants";
import type {
  PublicSubmissionView,
  SubmissionRecord,
  VideoRecord,
} from "@/types/submission";

export async function generateUniqueSubmissionId(): Promise<string> {
  const year = new Date().getFullYear();
  const key = `submissions_${year}`;

  const seq = await mutateDb((db) => {
    const current = Number(db.counters[key] ?? 0);
    const next = current + 1;
    db.counters[key] = next;
    return next;
  });

  return `AIFM-${year}-${String(seq).padStart(6, "0")}`;
}

export function buildInitialVideosMap(): Record<string, VideoRecord> {
  const map: Record<string, VideoRecord> = {};
  for (const q of TESTIMONIAL_QUESTIONS) {
    map[String(q.number)] = {
      questionNumber: q.number,
      questionTitle: q.title,
      driveFileId: null,
      fileName: null,
      mimeType: null,
      fileSize: null,
      uploadStatus: "pending",
      uploadedAt: null,
      updatedAt: null,
    };
  }
  return map;
}

export async function createSubmission(input: {
  studentName: string;
  whatsappNumber: string;
  countryCode: string;
  consentAccepted: boolean;
  promotionalConsent: boolean;
}): Promise<SubmissionRecord> {
  const submissionId = await generateUniqueSubmissionId();
  const now = new Date().toISOString();

  const record: SubmissionRecord = {
    submissionId,
    studentName: input.studentName.trim(),
    whatsappNumber: input.whatsappNumber.trim(),
    countryCode: input.countryCode.trim(),
    consentAccepted: input.consentAccepted,
    consentTimestamp: now,
    promotionalConsent: input.promotionalConsent,
    submissionStatus: "started",
    reviewStatus: "pending",
    currentQuestion: 1,
    createdAt: now,
    updatedAt: now,
    completedAt: null,
    googleDriveFolderId: null,
    googleDriveFolderUrl: null,
    videos: buildInitialVideosMap(),
  };

  await mutateDb((db) => {
    db.submissions[submissionId] = record;
  });

  return record;
}

export async function getSubmissionById(
  submissionId: string
): Promise<SubmissionRecord | null> {
  const db = await readDb();
  return db.submissions[submissionId] ?? null;
}

export async function updateSubmission(
  submissionId: string,
  updater: (record: SubmissionRecord) => void
): Promise<SubmissionRecord | null> {
  return mutateDb((db) => {
    const existing = db.submissions[submissionId];
    if (!existing) return null;
    updater(existing);
    return existing;
  });
}

export async function listAllSubmissions(): Promise<SubmissionRecord[]> {
  const db = await readDb();
  return Object.values(db.submissions);
}

export function toPublicSubmissionView(
  record: SubmissionRecord
): PublicSubmissionView {
  const safeVideos: PublicSubmissionView["videos"] = {};
  for (const [key, v] of Object.entries(record.videos)) {
    safeVideos[key] = {
      questionNumber: v.questionNumber,
      questionTitle: v.questionTitle,
      fileName: v.fileName,
      mimeType: v.mimeType,
      fileSize: v.fileSize,
      uploadStatus: v.uploadStatus,
      uploadedAt: v.uploadedAt,
    };
  }

  return {
    submissionId: record.submissionId,
    studentName: record.studentName,
    whatsappNumber: record.whatsappNumber,
    countryCode: record.countryCode,
    consentAccepted: record.consentAccepted,
    promotionalConsent: record.promotionalConsent,
    submissionStatus: record.submissionStatus,
    currentQuestion: record.currentQuestion,
    completedAt: record.completedAt,
    videos: safeVideos,
  };
}
