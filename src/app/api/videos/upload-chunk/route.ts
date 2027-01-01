import { NextRequest, NextResponse } from "next/server";
import { mutateDb, readDb } from "@/lib/local-db";
import { deleteDriveFile, verifyDriveFile } from "@/lib/google-drive";
import { getAuthenticatedStudentSession } from "@/lib/security";
import { toPublicSubmissionView } from "@/lib/submission-service";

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

    const db = await readDb();
    const uploadMeta = db.uploadSessions[uploadSessionId];

    if (!uploadMeta) {
      return NextResponse.json(
        { error: "Upload session expired or not found." },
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
      await mutateDb((draft) => {
        const sub = draft.submissions[session.submissionId];
        if (sub) {
          sub.updatedAt = new Date().toISOString();
          const vid = sub.videos[String(uploadMeta.questionNumber)];
          if (vid) vid.uploadStatus = "failed";
        }
      });
      return NextResponse.json(
        { error: `Google Drive upload failed (${driveRes.status}): ${errText}` },
        { status: 502 }
      );
    }

    const driveFile = (await driveRes.json()) as {
      id: string;
    };

    if (!driveFile.id) {
      return NextResponse.json(
        { error: "Google Drive did not return a file ID." },
        { status: 502 }
      );
    }

    const verified = await verifyDriveFile(driveFile.id);
    if (!verified) {
      return NextResponse.json(
        { error: "Upload verification failed on Google Drive." },
        { status: 502 }
      );
    }

    if (
      uploadMeta.previousDriveFileId &&
      uploadMeta.previousDriveFileId !== driveFile.id
    ) {
      await deleteDriveFile(uploadMeta.previousDriveFileId);
    }

    const now = new Date().toISOString();
    const qKey = String(uploadMeta.questionNumber);

    const updated = await mutateDb((draft) => {
      delete draft.uploadSessions[uploadSessionId];
      const sub = draft.submissions[session.submissionId];
      if (!sub) return null;

      const vid = sub.videos[qKey];
      if (vid) {
        vid.driveFileId = driveFile.id;
        vid.fileName = uploadMeta.fileName;
        vid.mimeType = uploadMeta.mimeType;
        vid.fileSize = verified.size || uploadMeta.fileSize;
        vid.uploadStatus = "uploaded";
        vid.uploadedAt = now;
        vid.updatedAt = now;
      }

      const allUploaded = [1, 2, 3, 4, 5].every(
        (n) => sub.videos[String(n)]?.uploadStatus === "uploaded"
      );
      sub.submissionStatus = allUploaded ? "ready_for_review" : "recording";
      if (uploadMeta.questionNumber < 5) {
        sub.currentQuestion = Math.max(
          sub.currentQuestion,
          uploadMeta.questionNumber + 1
        ) as 1 | 2 | 3 | 4 | 5;
      } else {
        sub.currentQuestion = 5;
      }
      sub.updatedAt = now;
      return sub;
    });

    return NextResponse.json({
      completed: true,
      submission: updated ? toPublicSubmissionView(updated) : null,
    });
  } catch (err) {
    console.error("PUT /api/videos/upload-chunk error:", err);
    return NextResponse.json(
      { error: "Chunk upload failed. Please retry." },
      { status: 500 }
    );
  }
}
