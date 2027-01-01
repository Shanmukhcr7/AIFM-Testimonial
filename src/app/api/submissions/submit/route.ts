import { NextRequest, NextResponse } from "next/server";
import { verifyDriveFile } from "@/lib/google-drive";
import {
  checkRateLimit,
  getAuthenticatedStudentSession,
  getClientIp,
} from "@/lib/security";
import {
  getSubmissionById,
  toPublicSubmissionView,
  updateSubmission,
} from "@/lib/submission-service";
import { buildWhatsAppUrl } from "@/lib/utils";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`submit_sub:${ip}`, 20, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many submission attempts. Please wait a moment." },
        { status: 429 }
      );
    }

    const session = await getAuthenticatedStudentSession(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized session." }, { status: 401 });
    }

    const submission = await getSubmissionById(session.submissionId);
    if (!submission) {
      return NextResponse.json({ error: "Submission not found." }, { status: 404 });
    }

    if (!submission.consentAccepted || !submission.studentName || !submission.whatsappNumber) {
      return NextResponse.json(
        { error: "Required student information or consent is missing." },
        { status: 400 }
      );
    }

    const whatsappDest = process.env.WHATSAPP_NUMBER ?? "";

    // Prevent duplicate submissions — return existing completed state idempotently
    if (submission.submissionStatus === "completed") {
      return NextResponse.json({
        submission: toPublicSubmissionView(submission),
        whatsappUrl: whatsappDest
          ? buildWhatsAppUrl(whatsappDest, submission.studentName, submission.submissionId)
          : null,
      });
    }

    // Verify either the single combined full video or all 5 individual videos
    if (submission.fullVideo?.driveFileId) {
      const verified = await verifyDriveFile(submission.fullVideo.driveFileId);
      if (!verified) {
        return NextResponse.json(
          { error: "Full testimonial video could not be verified. Please retry." },
          { status: 400 }
        );
      }
    } else {
      for (let q = 1; q <= 5; q++) {
        const video = submission.videos[String(q)];
        if (!video || video.uploadStatus !== "uploaded" || !video.driveFileId) {
          return NextResponse.json(
            {
              error: `Question 0${q} has not been uploaded yet. Please complete all 5 recordings before submitting.`,
            },
            { status: 400 }
          );
        }
      }
    }

    const now = new Date().toISOString();
    const updated = await updateSubmission(submission.submissionId, (rec) => {
      rec.submissionStatus = "completed";
      rec.completedAt = now;
      rec.updatedAt = now;
    });

    return NextResponse.json({
      submission: updated ? toPublicSubmissionView(updated) : null,
      whatsappUrl: whatsappDest
        ? buildWhatsAppUrl(whatsappDest, submission.studentName, submission.submissionId)
        : null,
    });
  } catch (err) {
    console.error("POST /api/submissions/submit error:", err);
    return NextResponse.json(
      { error: "Failed to finalize submission. Please try again." },
      { status: 500 }
    );
  }
}
