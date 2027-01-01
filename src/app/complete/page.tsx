"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { CinematicBackground } from "@/components/ui/CinematicBackground";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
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
              // Fetch fresh WhatsApp URL from idempotent submit endpoint if needed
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
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#08090D] text-white">
        <Loader2 className="h-8 w-8 animate-spin text-[#3B82F6]" />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col">
      <CinematicBackground />
      <Navbar />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-12 sm:px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
        >
          <Card className="p-7 text-center sm:p-10">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 220, damping: 16, delay: 0.1 }}
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3B82F6] to-[#8B5CF6] shadow-xl shadow-[#3B82F6]/30"
            >
              <CheckCircle2 className="h-9 w-9 text-white" />
            </motion.div>

            <h1 className="mt-6 font-[family-name:var(--font-ropa-sans)] text-3xl font-bold tracking-wide text-white sm:text-4xl">
              YOUR STORY HAS BEEN CAPTURED!
            </h1>

            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-white/75 sm:text-base">
              Thank you for sharing your AI filmmaking journey with AIFM. Your
              testimonial has been successfully submitted.
            </p>

            {submission && (
              <div className="mt-6 rounded-xl border border-white/10 bg-[#08090D]/80 p-4 text-left">
                <div className="grid gap-3 text-xs sm:grid-cols-2">
                  <div>
                    <span className="text-white/45 uppercase tracking-wider">
                      Creator Name
                    </span>
                    <p className="mt-0.5 text-sm font-semibold text-white">
                      {submission.studentName}
                    </p>
                  </div>
                  <div>
                    <span className="text-white/45 uppercase tracking-wider">
                      Submission ID
                    </span>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-[#3B82F6]">
                      {submission.submissionId}
                    </p>
                  </div>
                </div>

                {/* Five Completed Indicators */}
                <div className="mt-4 grid grid-cols-5 gap-2 border-t border-white/10 pt-4">
                  {TESTIMONIAL_QUESTIONS.map((q) => (
                    <div
                      key={q.number}
                      className="flex flex-col items-center gap-1 rounded-lg bg-emerald-500/10 py-2 text-[10px] font-medium text-emerald-300"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Q0{q.number}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* WhatsApp CTA */}
            <div className="mt-8 space-y-3">
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-13 w-full items-center justify-center gap-2.5 rounded-xl bg-[#25D366] px-6 text-sm font-bold tracking-wide text-[#08090D] shadow-lg shadow-[#25D366]/25 transition hover:brightness-110 sm:w-auto"
                >
                  <MessageCircle className="h-5 w-5" />
                  NOTIFY ON WHATSAPP
                  <ExternalLink className="h-4 w-4" />
                </a>
              ) : (
                <Button disabled size="lg" className="w-full sm:w-auto">
                  <MessageCircle className="h-5 w-5" />
                  NOTIFY ON WHATSAPP (Configure WHATSAPP_NUMBER)
                </Button>
              )}

              <p className="text-xs text-white/50">
                Clicking above opens WhatsApp with a pre-filled confirmation message.
                Please tap Send in WhatsApp to notify the AIFM team.
              </p>
            </div>

            <div className="mt-8 border-t border-white/10 pt-6">
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8B5CF6]">
                <Sparkles className="h-3.5 w-3.5" />
                Thank you for being part of AIFM. Keep creating. Keep imagining. Keep
                filmmaking.
              </p>
            </div>

            <div className="mt-6">
              <Link
                href="/"
                className="text-xs text-white/45 underline-offset-4 hover:text-white hover:underline"
              >
                Return to AIFM Home
              </Link>
            </div>
          </Card>
        </motion.div>
      </main>

      <Footer />
    </div>
  );
}
