import { NextRequest, NextResponse } from "next/server";
import { listAllSubmissions } from "@/lib/submission-service";
import type { AdminStats } from "@/types/submission";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = (searchParams.get("search") ?? "").trim().toLowerCase();
    const submissionStatus = searchParams.get("submissionStatus") ?? "all";
    const reviewStatus = searchParams.get("reviewStatus") ?? "all";
    const sortOrder = searchParams.get("sort") === "asc" ? "asc" : "desc";
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") ?? 15)));

    const allRecords = await listAllSubmissions();
    allRecords.sort((a, b) => {
      const ta = new Date(a.createdAt).getTime();
      const tb = new Date(b.createdAt).getTime();
      return sortOrder === "asc" ? ta - tb : tb - ta;
    });

    const stats: AdminStats = {
      total: allRecords.length,
      completed: allRecords.filter((s) => s.submissionStatus === "completed").length,
      inProgress: allRecords.filter(
        (s) =>
          s.submissionStatus !== "completed" && s.submissionStatus !== "failed"
      ).length,
      pendingReview: allRecords.filter(
        (s) =>
          s.submissionStatus === "completed" && s.reviewStatus === "pending"
      ).length,
      approved: allRecords.filter((s) => s.reviewStatus === "approved").length,
    };

    const filtered = allRecords.filter((s) => {
      if (
        submissionStatus !== "all" &&
        s.submissionStatus !== submissionStatus
      ) {
        return false;
      }
      if (reviewStatus !== "all" && s.reviewStatus !== reviewStatus) {
        return false;
      }
      if (search) {
        const hay = `${s.studentName} ${s.whatsappNumber} ${s.countryCode}${s.whatsappNumber} ${s.submissionId}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const totalFiltered = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * pageSize;
    const paginated = filtered.slice(offset, offset + pageSize).map((s) => ({
      submissionId: s.submissionId,
      studentName: s.studentName,
      whatsappNumber: s.whatsappNumber,
      countryCode: s.countryCode,
      submissionStatus: s.submissionStatus,
      reviewStatus: s.reviewStatus,
      currentQuestion: s.currentQuestion,
      createdAt: s.createdAt,
      completedAt: s.completedAt,
    }));

    return NextResponse.json({
      stats,
      submissions: paginated,
      pagination: {
        page: safePage,
        pageSize,
        totalFiltered,
        totalPages,
      },
    });
  } catch (err) {
    console.error("GET /api/admin/submissions error:", err);
    return NextResponse.json(
      { error: "Failed to load submissions." },
      { status: 500 }
    );
  }
}
