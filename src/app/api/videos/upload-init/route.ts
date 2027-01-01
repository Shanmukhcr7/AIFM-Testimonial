import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  ALLOWED_VIDEO_MIME_PREFIXES,
  MAX_VIDEO_SIZE_BYTES,
  TESTIMONIAL_QUESTIONS,
} from "@/lib/constants";
import {
  ensureStudentFolder,
  getAuthorizedDriveClient,
  initiateDriveResumableUpload,
} from "@/lib/google-drive";
import {
  checkRateLimit,
  getAuthenticatedStudentSession,
  getClientIp,
  signJsonToken,
} from "@/lib/security";
import { getExtensionFromMimeType, sanitizeForFileName } from "@/lib/utils";

const initSchema = z.object({
  questionNumber: z.number().int().min(0).max(5),
  mimeType: z.string().min(3).max(120),
  fileSize: z.number().int().positive().max(MAX_VIDEO_SIZE_BYTES),
});

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`upload_init:${ip}`, 40, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many upload requests. Please wait a moment." },
        { status: 429 }
      );
    }

    const session = await getAuthenticatedStudentSession(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized session." }, { status: 401 });
    }

    const body = await req.json();
    const parsed = initSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid upload parameters." },
        { status: 400 }
      );
    }

    const { questionNumber, mimeType, fileSize } = parsed.data;
    const baseMime = mimeType.toLowerCase().split(";")[0].trim();
    if (!ALLOWED_VIDEO_MIME_PREFIXES.includes(baseMime)) {
      return NextResponse.json(
        { error: `Unsupported video format (${baseMime}).` },
        { status: 400 }
      );
    }

    const studentName = session.studentName ?? "Student";
    const ext = getExtensionFromMimeType(baseMime);
    let fileName: string;

    if (questionNumber === 0) {
      fileName = `${sanitizeForFileName(studentName)}_${session.submissionId}_Full_Testimonial.${ext}`;
    } else {
      const question = TESTIMONIAL_QUESTIONS.find((q) => q.number === questionNumber);
      if (!question) {
        return NextResponse.json({ error: "Invalid question number." }, { status: 400 });
      }
      fileName = `${question.driveFileBaseName}.${ext}`;
    }

    const { drive } = await getAuthorizedDriveClient();
    const folder = await ensureStudentFolder(drive, studentName, session.submissionId);

    const uploadUri = await initiateDriveResumableUpload({
      folderId: folder.folderId,
      fileName,
      mimeType: baseMime,
      fileSize,
    });

    const uploadSessionId = signJsonToken({
      submissionId: session.submissionId,
      questionNumber,
      fileName,
      mimeType: baseMime,
      fileSize,
      uploadUri,
      previousDriveFileId: null,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({
      uploadSessionId,
      fileName,
    });
  } catch (err) {
    console.error("POST /api/videos/upload-init error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to initialize video upload.",
      },
      { status: 500 }
    );
  }
}
