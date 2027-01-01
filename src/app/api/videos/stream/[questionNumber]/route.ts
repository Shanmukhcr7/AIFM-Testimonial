import { NextRequest, NextResponse } from "next/server";
import { getAuthorizedDriveClient } from "@/lib/google-drive";
import { getAuthenticatedStudentSession } from "@/lib/security";
import { getSubmissionById } from "@/lib/submission-service";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ questionNumber: string }> }
) {
  try {
    const session = await getAuthenticatedStudentSession(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { questionNumber } = await context.params;
    const qNum = Number(questionNumber);
    if (!Number.isInteger(qNum) || qNum < 1 || qNum > 5) {
      return NextResponse.json({ error: "Invalid question number." }, { status: 400 });
    }

    const submission = await getSubmissionById(session.submissionId);
    if (!submission) {
      return NextResponse.json({ error: "Submission not found." }, { status: 404 });
    }

    const video = submission.videos[String(qNum)];
    if (!video || video.uploadStatus !== "uploaded" || !video.driveFileId) {
      return NextResponse.json({ error: "Video not uploaded yet." }, { status: 404 });
    }

    const { oauth2Client } = await getAuthorizedDriveClient();
    const { token } = await oauth2Client.getAccessToken();
    if (!token) {
      return NextResponse.json(
        { error: "Unable to authorize Google Drive." },
        { status: 500 }
      );
    }

    const range = req.headers.get("range");
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
    };
    if (range) headers["Range"] = range;

    const driveRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${video.driveFileId}?alt=media`,
      { headers }
    );

    if (!driveRes.ok && driveRes.status !== 206) {
      return NextResponse.json(
        { error: "Failed to stream video." },
        { status: driveRes.status }
      );
    }

    const responseHeaders = new Headers();
    responseHeaders.set(
      "Content-Type",
      video.mimeType || driveRes.headers.get("content-type") || "video/webm"
    );
    responseHeaders.set("Accept-Ranges", "bytes");
    responseHeaders.set("Cache-Control", "private, max-age=120");

    const contentLength = driveRes.headers.get("content-length");
    if (contentLength) responseHeaders.set("Content-Length", contentLength);

    const contentRange = driveRes.headers.get("content-range");
    if (contentRange) responseHeaders.set("Content-Range", contentRange);

    return new NextResponse(driveRes.body, {
      status: driveRes.status,
      headers: responseHeaders,
    });
  } catch (err) {
    console.error("GET /api/videos/stream/[questionNumber] error:", err);
    return NextResponse.json(
      { error: "Failed to stream video." },
      { status: 500 }
    );
  }
}
