import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSubmissionById, updateSubmission } from "@/lib/submission-service";
import { buildAdminWhatsAppStudentUrl } from "@/lib/utils";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const submission = await getSubmissionById(id);
    if (!submission) {
      return NextResponse.json({ error: "Submission not found." }, { status: 404 });
    }

    return NextResponse.json({
      submission,
      studentWhatsappUrl: buildAdminWhatsAppStudentUrl(
        submission.countryCode,
        submission.whatsappNumber,
        submission.studentName,
        submission.submissionId
      ),
    });
  } catch (err) {
    console.error("GET /api/admin/submissions/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to load submission details." },
      { status: 500 }
    );
  }
}

const updateReviewSchema = z.object({
  reviewStatus: z.enum(["pending", "reviewed", "approved"]),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid review status." },
        { status: 400 }
      );
    }

    const updated = await updateSubmission(id, (rec) => {
      rec.reviewStatus = parsed.data.reviewStatus;
      rec.updatedAt = new Date().toISOString();
    });

    if (!updated) {
      return NextResponse.json({ error: "Submission not found." }, { status: 404 });
    }

    return NextResponse.json({ submission: updated });
  } catch (err) {
    console.error("PATCH /api/admin/submissions/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update review status." },
      { status: 500 }
    );
  }
}
