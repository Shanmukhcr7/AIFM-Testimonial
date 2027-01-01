"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageCircle,
} from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { CinematicBackground } from "@/components/ui/CinematicBackground";
import { Card } from "@/components/ui/Card";
import { TESTIMONIAL_QUESTIONS } from "@/lib/constants";
import { fetchStudentApi } from "@/lib/student-session-client";
import type { PublicSubmissionView } from "@/types/submission";

export default function CompletePage() {
  const [submission, setSubmission] = useState<PublicSubmissionView | null>(null);
  const [whatsappUrl, setWhatsappUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (typeof window !== "undefined") {
          const cachedWa = window.sessionStorage.getItem("aifm_whatsapp_url");
          if (cachedWa) setWhatsappUrl(cachedWa);
        }

        const res = await fetchStudentApi("/api/submissions/me");
        if (res.ok) {
          const data = await res.json();
          if (active && data.submission) {
            setSubmission(data.submission);
            if (data.submission.submissionStatus === "completed") {
              const waRes = await fetchStudentApi("/api/submissions/submit", {
                method: "POST",
              });
              if (waRes.ok) {
                const waData = await waRes.json();
                if (active && waData.whatsappUrl) {
                  setWhatsappUrl(waData.whatsappUrl);
                }
              }
            }
          }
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
      <div className="flex min-h-screen flex-col items-center justify-center bg-white text-[#172033]">
        <Loader2 className="h-7 w-7 animate-spin text-[#5277E8]" />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col">
      <CinematicBackground />
      <Navbar />

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-5 py-14 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="text-center"
        >
          {/* Subtle animated success checkmark */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#EAF8F1] text-[#16A36A]"
          >
            <Check className="h-8 w-8 stroke-[2.25]" />
          </motion.div>

          <h1 className="mt-6 font-[family-name:var(--font-ropa-sans)] text-3xl font-normal tracking-tight text-[#172033] sm:text-4xl">
            Your Story Has Been Captured!
          </h1>

          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#64748B] sm:text-base">
            Thank you for sharing your creative journey with AIFM. Your
            testimonial has been successfully submitted.
          </p>

          {/* Simple completion summary */}
          {submission && (
            <Card className="mt-8 p-5 text-left">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9EDF3] pb-4 text-xs">
                <div>
                  <span className="text-[#94A3B8]">Creator</span>
                  <p className="mt-0.5 text-sm font-semibold text-[#172033]">
                    {submission.studentName}
                  </p>
                </div>
                <div className="sm:text-right">
                  <span className="text-[#94A3B8]">Submission Reference</span>
                  <p className="mt-0.5 font-mono text-sm font-medium text-[#5277E8]">
                    {submission.submissionId}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-5 gap-2">
                {TESTIMONIAL_QUESTIONS.map((q) => (
                  <div
                    key={q.number}
                    className="flex flex-col items-center gap-1 rounded-xl bg-[#EAF8F1] py-2.5 text-[11px] font-medium text-[#16A36A]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Q0{q.number}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Soft green WhatsApp CTA */}
          <div className="mt-8 space-y-3">
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#16A36A] px-6 text-sm font-medium text-white shadow-sm transition hover:bg-[#138A59] sm:w-auto"
              >
                <MessageCircle className="h-4 w-4" />
                Continue to WhatsApp
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : (
              <span className="inline-flex h-12 items-center justify-center rounded-xl bg-[#F5F7FB] px-6 text-sm font-medium text-[#64748B]">
                Submission Confirmed
              </span>
            )}

            <p className="text-xs text-[#94A3B8]">
              Opens WhatsApp with a pre-filled confirmation message.
            </p>
          </div>

          <div className="mt-8">
            <Link
              href="/"
              className="text-xs font-medium text-[#64748B] transition-colors hover:text-[#172033]"
            >
              Return to Home
            </Link>
          </div>
        </motion.div>
      </main>

      <Footer />
    </div>
  );
}
