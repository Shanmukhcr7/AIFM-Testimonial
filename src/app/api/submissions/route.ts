import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { buildInitialVideosMap, toPublicSubmissionView } from "@/lib/submission-service";
import {
  checkRateLimit,
  createStudentSessionToken,
  getClientIp,
  STUDENT_COOKIE_NAME,
} from "@/lib/security";
import type { SubmissionRecord } from "@/types/submission";

const createSubmissionSchema = z.object({
  studentName: z
    .string()
    .trim()
    .min(2, "Please enter your full name (at least 2 characters).")
    .max(100, "Name must be under 100 characters."),
  countryCode: z
    .string()
    .trim()
    .regex(/^\+\d{1,4}$/, "Please select a valid country calling code."),
  whatsappNumber: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, ""))
    .refine(
      (v) => /^\d{6,15}$/.test(v),
      "Please enter a valid WhatsApp number (6–15 digits, without country code)."
    ),
  consentAccepted: z.literal(true, {
    error: "You must accept the recording consent to continue.",
  }),
  promotionalConsent: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`create_sub:${ip}`, 20, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Too many requests. Please try again in ${rate.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = createSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message ?? "Invalid input.";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const year = new Date().getFullYear();
    const randomSuffix = String(crypto.randomInt(100000, 999999));
    const submissionId = `AIFM-${year}-${randomSuffix}`;
    const now = new Date().toISOString();

    const record: SubmissionRecord = {
      submissionId,
      studentName: parsed.data.studentName,
      whatsappNumber: parsed.data.whatsappNumber,
      countryCode: parsed.data.countryCode,
      consentAccepted: parsed.data.consentAccepted,
      consentTimestamp: now,
      promotionalConsent: parsed.data.promotionalConsent,
      submissionStatus: "started",
      reviewStatus: "pending",
      currentQuestion: 1,
      createdAt: now,
      updatedAt: now,
      completedAt: null,
      googleDriveFolderId: null,
      googleDriveFolderUrl: null,
      videos: buildInitialVideosMap(),
    };

    const sessionToken = createStudentSessionToken(submissionId, {
      studentName: record.studentName,
      countryCode: record.countryCode,
      whatsappNumber: record.whatsappNumber,
      consentAccepted: record.consentAccepted,
      promotionalConsent: record.promotionalConsent,
    });

    const response = NextResponse.json(
      {
        submission: toPublicSubmissionView(record),
        sessionToken,
      },
      { status: 201 }
    );

    response.cookies.set(STUDENT_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (err) {
    console.error("POST /api/submissions error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to start your testimonial session. Please try again.",
      },
      { status: 500 }
    );
  }
}
