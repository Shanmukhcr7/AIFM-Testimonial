"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Search,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface SubmissionListRow {
  submissionId: string;
  studentName: string;
  whatsappNumber: string;
  countryCode: string;
  submissionStatus: string;
  reviewStatus: string;
  createdAt: string;
}

function SubmissionsContent() {
  const searchParams = useSearchParams();
  const initialReview = searchParams.get("reviewStatus") ?? "all";

  const [rows, setRows] = useState<SubmissionListRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [submissionStatus, setSubmissionStatus] = useState("all");
  const [reviewStatus, setReviewStatus] = useState(initialReview);
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalFiltered, setTotalFiltered] = useState(0);

  useEffect(() => {
    setReviewStatus(searchParams.get("reviewStatus") ?? "all");
    setPage(1);
  }, [searchParams]);

  const fetchRows = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        search,
        submissionStatus,
        reviewStatus,
        sort: sortOrder,
        page: String(page),
        pageSize: "15",
      });
      const res = await fetch(`/api/admin/submissions?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load submissions.");
      setRows(data.submissions ?? []);
      setTotalPages(data.pagination?.totalPages ?? 1);
      setTotalFiltered(data.pagination?.totalFiltered ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load submissions.");
    } finally {
      setLoading(false);
    }
  }, [search, submissionStatus, reviewStatus, sortOrder, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRows();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchRows]);

  const pageTitle =
    reviewStatus === "pending"
      ? "Pending Reviews"
      : reviewStatus === "approved"
        ? "Approved Testimonials"
        : "Submissions";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-ropa-sans)] text-2xl font-normal text-[#172033] sm:text-3xl">
          {pageTitle}
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Search, filter, and review student testimonial submissions.
        </p>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="text"
              placeholder="Search name, phone, or AIFM ID..."
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              className="h-10 w-full rounded-xl border border-[#E9EDF3] bg-[#F8FAFC] pr-4 pl-10 text-sm text-[#172033] placeholder:text-[#94A3B8] focus:border-[#5277E8] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by submission status"
            value={submissionStatus}
            onChange={(e) => {
              setPage(1);
              setSubmissionStatus(e.target.value);
            }}
            className="h-10 rounded-xl border border-[#E9EDF3] bg-[#F8FAFC] px-3 text-xs text-[#172033] focus:border-[#5277E8] focus:bg-white focus:outline-none"
          >
            <option value="all">All Submission Statuses</option>
            <option value="completed">Completed</option>
            <option value="ready_for_review">Ready for Review</option>
            <option value="uploading">Uploading</option>
            <option value="recording">Recording</option>
            <option value="started">Started</option>
            <option value="failed">Failed</option>
          </select>

          <div className="flex gap-2">
            <select
              aria-label="Filter by review status"
              value={reviewStatus}
              onChange={(e) => {
                setPage(1);
                setReviewStatus(e.target.value);
              }}
              className="h-10 flex-1 rounded-xl border border-[#E9EDF3] bg-[#F8FAFC] px-3 text-xs text-[#172033] focus:border-[#5277E8] focus:bg-white focus:outline-none"
            >
              <option value="all">All Reviews</option>
              <option value="pending">Pending</option>
              <option value="reviewed">Reviewed</option>
              <option value="approved">Approved</option>
            </select>

            <button
              type="button"
              onClick={() =>
                setSortOrder((s) => (s === "desc" ? "asc" : "desc"))
              }
              title="Toggle date sort"
              className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#E9EDF3] bg-[#F8FAFC] px-3 text-xs text-[#172033] hover:border-[#5277E8]"
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-[#64748B]" />
              {sortOrder === "desc" ? "Newest" : "Oldest"}
            </button>
          </div>
        </div>
      </Card>

      {error && (
        <Card className="border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </Card>
      )}

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E9EDF3] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
              <tr>
                <th className="px-6 py-3">Student Name</th>
                <th className="px-6 py-3">WhatsApp</th>
                <th className="px-6 py-3">Submission ID</th>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Submission</th>
                <th className="px-6 py-3">Review</th>
                <th className="px-6 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9EDF3]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#5277E8]" />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-12 text-center text-sm text-[#94A3B8]"
                  >
                    No submissions match your filters.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.submissionId} className="hover:bg-[#F8FAFC]">
                    <td className="px-6 py-4 font-medium text-[#172033]">
                      {row.studentName}
                    </td>
                    <td className="px-6 py-4 text-xs text-[#64748B]">
                      {row.countryCode} {row.whatsappNumber}
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-[#5277E8]">
                      {row.submissionId}
                    </td>
                    <td className="px-6 py-4 text-xs text-[#64748B]">
                      {new Date(row.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex rounded-full bg-[#F5F7FB] px-2.5 py-0.5 text-[11px] capitalize text-[#64748B]">
                        {row.submissionStatus.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                          row.reviewStatus === "approved"
                            ? "bg-[#EAF8F1] text-[#16A36A]"
                            : row.reviewStatus === "reviewed"
                              ? "bg-[#EAF0FF] text-[#5277E8]"
                              : "bg-[#F5F7FB] text-[#64748B]"
                        }`}
                      >
                        {row.reviewStatus}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/admin/submissions/${row.submissionId}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E9EDF3] bg-white px-3 py-1.5 text-xs font-medium text-[#172033] transition hover:border-[#5277E8] hover:text-[#5277E8]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-[#E9EDF3] px-6 py-3 text-xs text-[#64748B]">
          <span>
            Showing {rows.length} of {totalFiltered} submissions
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </Button>
            <span>
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default function AdminSubmissionsPage() {
  return (
    <AdminShell>
      <Suspense
        fallback={
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-7 w-7 animate-spin text-[#5277E8]" />
          </div>
        }
      >
        <SubmissionsContent />
      </Suspense>
    </AdminShell>
  );
}
