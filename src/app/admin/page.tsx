"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  Film,
  Loader2,
  Sparkles,
  Users,
} from "lucide-react";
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
        <Loader2 className="h-7 w-7 animate-spin text-[#3B82F6]" />
      </div>
    );
  }

  if (error) {
    return <Card className="p-6 text-sm text-red-300">{error}</Card>;
  }

  const statCards = [
    {
      label: "Total Submissions",
      value: stats?.total ?? 0,
      icon: Users,
      accent: "text-[#3B82F6] bg-[#3B82F6]/15",
    },
    {
      label: "Completed",
      value: stats?.completed ?? 0,
      icon: CheckCircle2,
      accent: "text-emerald-400 bg-emerald-500/15",
    },
    {
      label: "In Progress",
      value: stats?.inProgress ?? 0,
      icon: Clock,
      accent: "text-amber-400 bg-amber-500/15",
    },
    {
      label: "Pending Review",
      value: stats?.pendingReview ?? 0,
      icon: Film,
      accent: "text-[#8B5CF6] bg-[#8B5CF6]/15",
    },
    {
      label: "Approved",
      value: stats?.approved ?? 0,
      icon: Sparkles,
      accent: "text-cyan-400 bg-cyan-500/15",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-[family-name:var(--font-ropa-sans)] text-2xl font-bold tracking-wide text-white sm:text-3xl">
            AIFM STUDIO OVERVIEW
          </h1>
          <p className="mt-1 text-sm text-white/60">
            Monitor student testimonial recordings and manage reviews.
          </p>
        </div>
        <Link href="/admin/submissions">
          <Button>
            View All Submissions
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {statCards.map((item) => (
          <Card key={item.label} className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-white/55">
                {item.label}
              </span>
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${item.accent}`}
              >
                <item.icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 font-[family-name:var(--font-ropa-sans)] text-3xl font-bold text-white">
              {item.value}
            </p>
          </Card>
        ))}
      </div>

      {/* Recent Submissions */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 className="text-sm font-semibold tracking-wide text-white uppercase">
            Recent Submissions
          </h2>
          <Link
            href="/admin/submissions"
            className="text-xs font-medium text-[#3B82F6] hover:underline"
          >
            See all
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-white/[0.02] text-xs text-white/50 uppercase">
              <tr>
                <th className="px-6 py-3">Student</th>
                <th className="px-6 py-3">Submission ID</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Review</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {recent.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-10 text-center text-sm text-white/50"
                  >
                    No student submissions yet.
                  </td>
                </tr>
              ) : (
                recent.map((row) => (
                  <tr key={row.submissionId} className="hover:bg-white/[0.02]">
                    <td className="px-6 py-4 font-medium text-white">
                      {row.studentName}
                      <div className="text-xs text-white/45">
                        {row.countryCode} {row.whatsappNumber}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-[#3B82F6]">
                      {row.submissionId}
                    </td>
                    <td className="px-6 py-4 text-xs capitalize text-white/80">
                      {row.submissionStatus.replace(/_/g, " ")}
                    </td>
                    <td className="px-6 py-4 text-xs capitalize text-white/80">
                      {row.reviewStatus}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/admin/submissions/${row.submissionId}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-white hover:border-[#3B82F6] hover:text-[#3B82F6]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Review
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
