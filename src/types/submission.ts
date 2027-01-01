export type SubmissionStatus =
  | "started"
  | "recording"
  | "uploading"
  | "ready_for_review"
  | "completed"
  | "failed";

export type ReviewStatus = "pending" | "reviewed" | "approved";

export type VideoUploadStatus =
  | "pending"
  | "recorded"
  | "uploading"
  | "uploaded"
  | "failed";

export interface VideoRecord {
  questionNumber: 1 | 2 | 3 | 4 | 5;
  questionTitle: string;
  driveFileId: string | null;
  fileName: string | null;
  mimeType: string | null;
  fileSize: number | null;
  uploadStatus: VideoUploadStatus;
  uploadedAt: string | null;
  updatedAt: string | null;
}

export interface SubmissionRecord {
  submissionId: string;
  studentName: string;
  whatsappNumber: string;
  countryCode: string;
  consentAccepted: boolean;
  consentTimestamp: string;
  promotionalConsent: boolean;
  submissionStatus: SubmissionStatus;
  reviewStatus: ReviewStatus;
  currentQuestion: 1 | 2 | 3 | 4 | 5;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  googleDriveFolderId: string | null;
  googleDriveFolderUrl: string | null;
  fullVideo?: {
    driveFileId: string;
    fileName: string;
    mimeType: string;
    fileSize: number;
    uploadedAt: string;
  } | null;
  videos: Record<string, VideoRecord>;
}

export interface PublicSubmissionView {
  submissionId: string;
  studentName: string;
  whatsappNumber: string;
  countryCode: string;
  consentAccepted: boolean;
  promotionalConsent: boolean;
  submissionStatus: SubmissionStatus;
  currentQuestion: 1 | 2 | 3 | 4 | 5;
  completedAt: string | null;
  videos: Record<
    string,
    {
      questionNumber: 1 | 2 | 3 | 4 | 5;
      questionTitle: string;
      fileName: string | null;
      mimeType: string | null;
      fileSize: number | null;
      uploadStatus: VideoUploadStatus;
      uploadedAt: string | null;
    }
  >;
}

export interface AdminStats {
  total: number;
  completed: number;
  inProgress: number;
  pendingReview: number;
  approved: number;
}
