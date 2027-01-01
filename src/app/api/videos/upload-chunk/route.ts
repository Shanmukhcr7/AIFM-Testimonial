import { NextRequest, NextResponse } from "next/server";
import type { UploadSessionMeta } from "@/lib/local-db";
import { getAuthenticatedStudentSession, verifyJsonToken } from "@/lib/security";
import { buildInitialVideosMap } from "@/lib/submission-service";
import { buildWhatsAppUrl } from "@/lib/utils";
import type { PublicSubmissionView } from "@/types/submission";

export async function PUT(req: NextRequest) {
  try {
    const session = await getAuthenticatedStudentSession(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized session." }, { status: 401 });
    }

    const uploadSessionId = req.headers.get("x-upload-session-id");
    const contentRange = req.headers.get("content-range");
    const contentType = req.headers.get("content-type") ?? "application/octet-stream";

    if (!uploadSessionId || !contentRange) {
      return NextResponse.json(
        { error: "Missing upload session or Content-Range header." },
        { status: 400 }
      );
    }

    const uploadMeta = verifyJsonToken<UploadSessionMeta>(uploadSessionId);
    if (!uploadMeta) {
      return NextResponse.json(
        { error: "Upload session expired or invalid." },
        { status: 404 }
      );
    }

    if (uploadMeta.submissionId !== session.submissionId) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const chunkBuffer = Buffer.from(await req.arrayBuffer());

    const driveRes = await fetch(uploadMeta.uploadUri, {
      method: "PUT",
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(chunkBuffer.byteLength),
        "Content-Range": contentRange,
      },
      body: chunkBuffer,
    });

    if (driveRes.status === 308) {
      return NextResponse.json({
        completed: false,
        range: driveRes.headers.get("range"),
      });
    }

    if (!driveRes.ok) {
      const errText = await driveRes.text();
      return NextResponse.json(
        { error: `Upload failed (${driveRes.status}): ${errText}` },
        { status: 502 }
      );
    }

    const driveFile = (await driveRes.json()) as { id: string };
    if (!driveFile.id) {
      return NextResponse.json(
        { error: "Storage did not return a file ID." },
        { status: 502 }
      );
    }

    const now = new Date().toISOString();
    const studentName = session.studentName ?? "Student";
    const videos = buildInitialVideosMap();
    for (let n = 1; n <= 5; n++) {
      videos[String(n)].uploadStatus = "uploaded";
      videos[String(n)].uploadedAt = now;
    }

    const view: PublicSubmissionView = {
      submissionId: session.submissionId,
      studentName,
      whatsappNumber: session.whatsappNumber ?? "",
      countryCode: session.countryCode ?? "+91",
      consentAccepted: Boolean(session.consentAccepted ?? true),
      promotionalConsent: Boolean(session.promotionalConsent ?? true),
      submissionStatus: "completed",
      currentQuestion: 5,
      completedAt: now,
      videos,
    };

    const whatsappDest = process.env.WHATSAPP_NUMBER ?? "";
    const whatsappUrl = whatsappDest
      ? buildWhatsAppUrl(whatsappDest, studentName, session.submissionId)
      : null;

    return NextResponse.json({
      completed: true,
      submission: view,
      whatsappUrl,
    });
  } catch (err) {
    console.error("PUT /api/videos/upload-chunk error:", err);
    return NextResponse.json(
      { error: "Chunk upload failed. Please retry." },
      { status: 500 }
    );
  }
}
