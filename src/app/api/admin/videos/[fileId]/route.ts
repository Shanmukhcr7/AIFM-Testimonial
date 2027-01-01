import { NextRequest, NextResponse } from "next/server";
import { getAuthorizedDriveClient } from "@/lib/google-drive";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ fileId: string }> }
) {
  try {
    const { fileId } = await context.params;
    if (!fileId || !/^[a-zA-Z0-9_-]+$/.test(fileId)) {
      return NextResponse.json({ error: "Invalid file ID." }, { status: 400 });
    }

    const { oauth2Client, drive } = await getAuthorizedDriveClient();
    const { token } = await oauth2Client.getAccessToken();
    if (!token) {
      return NextResponse.json(
        { error: "Unable to authorize Google Drive." },
        { status: 500 }
      );
    }

    const meta = await drive.files.get({
      fileId,
      fields: "mimeType, size, name",
    });

    const range = req.headers.get("range");
    const driveHeaders: Record<string, string> = {
      Authorization: `Bearer ${token}`,
    };
    if (range) {
      driveHeaders["Range"] = range;
    }

    const driveRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
      { headers: driveHeaders }
    );

    if (!driveRes.ok && driveRes.status !== 206) {
      return NextResponse.json(
        { error: "Failed to stream video from Google Drive." },
        { status: driveRes.status }
      );
    }

    const responseHeaders = new Headers();
    responseHeaders.set(
      "Content-Type",
      meta.data.mimeType ?? driveRes.headers.get("content-type") ?? "video/webm"
    );
    responseHeaders.set("Accept-Ranges", "bytes");
    responseHeaders.set("Cache-Control", "private, max-age=300");

    const contentLength = driveRes.headers.get("content-length");
    if (contentLength) responseHeaders.set("Content-Length", contentLength);

    const contentRange = driveRes.headers.get("content-range");
    if (contentRange) responseHeaders.set("Content-Range", contentRange);

    return new NextResponse(driveRes.body, {
      status: driveRes.status,
      headers: responseHeaders,
    });
  } catch (err) {
    console.error("GET /api/admin/videos/[fileId] error:", err);
    return NextResponse.json(
      { error: "Failed to stream video." },
      { status: 500 }
    );
  }
}
