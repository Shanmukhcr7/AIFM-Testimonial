import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedStudentSession } from "@/lib/security";
import {
  getSubmissionById,
  toPublicSubmissionView,
  updateSubmission,
} from "@/lib/submission-service";

export async function GET(req: NextRequest) {
  try {
    const session = await getAuthenticatedStudentSession(req);
    if (!session) {
      return NextResponse.json(
        { error: "No active student session found." },
        { status: 401 }
      );
    }

    const submission = await getSubmissionById(session.submissionId);
    if (!submission) {
      return NextResponse.json(
        { error: "Submission record not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      submission: toPublicSubmissionView(submission),
    });
  } catch (err) {
    console.error("GET /api/submissions/me error:", err);
    return NextResponse.json(
      { error: "Failed to load session." },
      { status: 500 }
    );
  }
}

const patchSchema = z.object({
  currentQuestion: z.number().int().min(1).max(5).optional(),
  submissionStatus: z
    .enum(["started", "recording", "uploading", "ready_for_review"])
    .optional(),
  recordedQuestion: z
    .object({
      questionNumber: z.number().int().min(1).max(5),
      mimeType: z.string().min(3).max(120),
      fileSize: z.number().int().positive(),
    })
    .optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const session = await getAuthenticatedStudentSession(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
    }

    const existing = await getSubmissionById(session.submissionId);
    if (!existing) {
      return NextResponse.json({ error: "Submission not found." }, { status: 404 });
    }
    if (existing.submissionStatus === "completed") {
      return NextResponse.json(
        { error: "Submission is already completed." },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const updated = await updateSubmission(session.submissionId, (rec) => {
      rec.updatedAt = now;

      if (parsed.data.recordedQuestion) {
        const rq = parsed.data.recordedQuestion;
        const vid = rec.videos[String(rq.questionNumber)];
        if (vid) {
          vid.mimeType = rq.mimeType;
          vid.fileSize = rq.fileSize;
          vid.uploadStatus = "recorded";
          vid.updatedAt = now;
        }
        const allReady = [1, 2, 3, 4, 5].every((n) => {
          const st = rec.videos[String(n)]?.uploadStatus;
          return st === "recorded" || st === "uploaded";
        });
        rec.submissionStatus = allReady ? "ready_for_review" : "recording";
        if (rq.questionNumber < 5) {
          rec.currentQuestion = Math.max(
            rec.currentQuestion,
            rq.questionNumber + 1
          ) as 1 | 2 | 3 | 4 | 5;
        } else {
          rec.currentQuestion = 5;
        }
      }

      if (parsed.data.currentQuestion !== undefined) {
        rec.currentQuestion = parsed.data.currentQuestion as 1 | 2 | 3 | 4 | 5;
      }
      if (parsed.data.submissionStatus !== undefined) {
        rec.submissionStatus = parsed.data.submissionStatus;
      }
    });

    return NextResponse.json({
      submission: updated ? toPublicSubmissionView(updated) : null,
    });
  } catch (err) {
    console.error("PATCH /api/submissions/me error:", err);
    return NextResponse.json(
      { error: "Failed to update session." },
      { status: 500 }
    );
  }
}
