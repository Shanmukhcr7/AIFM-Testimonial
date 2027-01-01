import { NextRequest, NextResponse } from "next/server";
import { mutateDb, type UploadSessionMeta } from "@/lib/local-db";
import { deleteDriveFile } from "@/lib/google-drive";
import { getAuthenticatedStudentSession, verifyJsonToken } from "@/lib/security";
import { toPublicSubmissionView } from "@/lib/submission-service";
import { buildWhatsAppUrl } from "@/lib/utils";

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
      await mutateDb((draft) => {
        const sub = draft.submissions[session.submissionId];
        if (sub) {
          sub.updatedAt = new Date().toISOString();
          if (uploadMeta.questionNumber > 0) {
            const vid = sub.videos[String(uploadMeta.questionNumber)];
            if (vid) vid.uploadStatus = "failed";
          }
        }
      });
      return NextResponse.json(
        { error: `Upload failed (${driveRes.status}): ${errText}` },
        { status: 502 }
      );
    }

    const driveFile = (await driveRes.json()) as {
      id: string;
      size?: string;
    };

    if (!driveFile.id) {
      return NextResponse.json(
        { error: "Storage did not return a file ID." },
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
    const verifiedSize = Number(driveFile.size ?? 0) || uploadMeta.fileSize;

    const updated = await mutateDb((draft) => {
      const sub = draft.submissions[session.submissionId];
      if (!sub) return null;

      if (uploadMeta.questionNumber === 0) {
        // Single combined full testimonial video — mark all 5 questions & submission complete
        sub.fullVideo = {
          driveFileId: driveFile.id,
          fileName: uploadMeta.fileName,
          mimeType: uploadMeta.mimeType,
          fileSize: verifiedSize,
          uploadedAt: now,
        };
        for (let n = 1; n <= 5; n++) {
          const vid = sub.videos[String(n)];
          if (vid) {
            vid.uploadStatus = "uploaded";
            vid.uploadedAt = now;
            vid.updatedAt = now;
          }
        }
        sub.submissionStatus = "completed";
        sub.completedAt = now;
        sub.updatedAt = now;
        return sub;
      }

      const qKey = String(uploadMeta.questionNumber);
      const vid = sub.videos[qKey];
      if (vid) {
        vid.driveFileId = driveFile.id;
        vid.fileName = uploadMeta.fileName;
        vid.mimeType = uploadMeta.mimeType;
        vid.fileSize = verifiedSize;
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

    const whatsappDest = process.env.WHATSAPP_NUMBER ?? "";
    const whatsappUrl =
      updated && updated.submissionStatus === "completed" && whatsappDest
        ? buildWhatsAppUrl(whatsappDest, updated.studentName, updated.submissionId)
        : null;

    return NextResponse.json({
      completed: true,
      submission: updated ? toPublicSubmissionView(updated) : null,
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
