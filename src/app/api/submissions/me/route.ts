import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudentSession } from "@/lib/security";
import { buildInitialVideosMap } from "@/lib/submission-service";
import type { PublicSubmissionView } from "@/types/submission";

export async function GET(req: NextRequest) {
  try {
    const session = await getAuthenticatedStudentSession(req);
    if (!session) {
      return NextResponse.json(
        { error: "No active student session found." },
        { status: 401 }
      );
    }

    const view: PublicSubmissionView = {
      submissionId: session.submissionId,
      studentName: session.studentName ?? "Student",
      whatsappNumber: session.whatsappNumber ?? "",
      countryCode: session.countryCode ?? "+91",
      consentAccepted: Boolean(session.consentAccepted ?? true),
      promotionalConsent: Boolean(session.promotionalConsent ?? true),
      submissionStatus: "started",
      currentQuestion: 1,
      completedAt: null,
      videos: buildInitialVideosMap(),
    };

    return NextResponse.json({ submission: view });
  } catch (err) {
    console.error("GET /api/submissions/me error:", err);
    return NextResponse.json(
      { error: "Failed to load session." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getAuthenticatedStudentSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  return NextResponse.json({ ok: true });
}
