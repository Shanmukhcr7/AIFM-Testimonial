"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Eye, Loader2 } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import type { AdminStats } from "@/types/submission";

interface SummaryRow {
  submissionId: string;
  studentName: string;
  whatsappNumber: string;
  countryCode: string;
  submissionStatus: string;
  reviewStatus: string;
  createdAt: string;
}

function DashboardContent() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recent, setRecent] = useState<SummaryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/admin/submissions?pageSize=6");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load dashboard.");
        if (active) {
          setStats(data.stats);
          setRecent(data.submissions ?? []);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Error loading stats.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-7 w-7 animate-spin text-[#5277E8]" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50 p-5 text-sm text-red-700">
        {error}
      </Card>
    );
  }

  const statCards = [
    { label: "Total Submissions", value: stats?.total ?? 0 },
    { label: "Completed", value: stats?.completed ?? 0 },
    { label: "In Progress", value: stats?.inProgress ?? 0 },
    { label: "Pending Review", value: stats?.pendingReview ?? 0 },
    { label: "Approved", value: stats?.approved ?? 0 },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-[family-name:var(--font-ropa-sans)] text-2xl font-normal text-[#172033] sm:text-3xl">
            Overview
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Monitor student testimonial recordings and manage reviews.
          </p>
        </div>
        <Link href="/admin/submissions">
          <Button>
            All Submissions
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>

      {/* Minimal Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {statCards.map((item) => (
          <Card key={item.label} className="p-5">
            <span className="text-xs font-medium text-[#64748B]">
              {item.label}
            </span>
            <p className="mt-2 font-[family-name:var(--font-ropa-sans)] text-3xl font-normal text-[#172033]">
              {item.value}
            </p>
          </Card>
        ))}
      </div>

      {/* Recent Submissions Table */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E9EDF3] px-6 py-4">
          <h2 className="text-sm font-semibold text-[#172033]">
            Recent Submissions
          </h2>
          <Link
            href="/admin/submissions"
            className="text-xs font-medium text-[#5277E8] hover:underline"
          >
            View all
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E9EDF3] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
              <tr>
                <th className="px-6 py-3">Student</th>
                <th className="px-6 py-3">Submission ID</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Review</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9EDF3]">
              {recent.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-10 text-center text-sm text-[#94A3B8]"
                  >
                    No student submissions yet.
                  </td>
                </tr>
              ) : (
                recent.map((row) => (
                  <tr key={row.submissionId} className="hover:bg-[#F8FAFC]">
                    <td className="px-6 py-4 font-medium text-[#172033]">
                      {row.studentName}
                      <div className="text-xs font-normal text-[#64748B]">
                        {row.countryCode} {row.whatsappNumber}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-[#5277E8]">
                      {row.submissionId}
                    </td>
                    <td className="px-6 py-4 text-xs capitalize text-[#64748B]">
                      {row.submissionStatus.replace(/_/g, " ")}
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
      </Card>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <AdminShell>
      <DashboardContent />
    </AdminShell>
  );
}
