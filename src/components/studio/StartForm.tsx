"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { AlertCircle, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { CinematicBackground } from "@/components/ui/CinematicBackground";
import { Button } from "@/components/ui/Button";
import { ResumeBanner } from "@/components/studio/ResumeBanner";
import { COUNTRY_CODES } from "@/lib/constants";
import { saveStudentSession } from "@/lib/student-session-client";

export function StartForm() {
  const router = useRouter();
  const [studentName, setStudentName] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmedName = studentName.trim();
    const cleanedPhone = whatsappNumber.replace(/[\s-]/g, "");

    if (trimmedName.length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!/^\d{6,15}$/.test(cleanedPhone)) {
      setError("Please enter a valid WhatsApp number (6–15 digits).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: trimmedName,
          countryCode,
          whatsappNumber: cleanedPhone,
          consentAccepted: true,
          promotionalConsent: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to start your session.");
      }

      if (data.submission?.submissionId && data.sessionToken) {
        saveStudentSession(data.submission.submissionId, data.sessionToken);
      }

      router.push("/record");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-dvh flex-col">
      <CinematicBackground />
      <Navbar />

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-6 sm:px-6 sm:py-10">
        <ResumeBanner />

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
        >
          <div className="mb-6">
            <h1 className="font-[family-name:var(--font-ropa-sans)] text-3xl font-normal tracking-tight text-[#172033] sm:text-4xl">
              Let&apos;s Get To Know You.
            </h1>
            <p className="mt-1.5 text-sm text-[#64748B]">
              First, tell us a little about yourself before we begin.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                <span>{error}</span>
              </div>
            )}

            {/* Full Name */}
            <div>
              <label
                htmlFor="studentName"
                className="mb-1.5 block text-sm font-medium text-[#172033]"
              >
                Full Name
              </label>
              <input
                id="studentName"
                type="text"
                required
                autoComplete="name"
                placeholder="Enter your full name"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="h-12 w-full rounded-xl border border-[#E9EDF3] bg-white px-4 text-base text-[#172033] placeholder:text-[#94A3B8] transition focus:border-[#5277E8] focus:outline-none focus:ring-4 focus:ring-[#5277E8]/10 sm:text-sm"
              />
            </div>

            {/* Country Code & WhatsApp Number on one clean row */}
            <div>
              <label
                htmlFor="whatsappNumber"
                className="mb-1.5 block text-sm font-medium text-[#172033]"
              >
                WhatsApp Number
              </label>
              <div className="flex flex-row gap-2.5">
                <select
                  aria-label="Country calling code"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="h-12 w-28 shrink-0 rounded-xl border border-[#E9EDF3] bg-white px-2.5 text-base text-[#172033] transition focus:border-[#5277E8] focus:outline-none focus:ring-4 focus:ring-[#5277E8]/10 sm:w-36 sm:text-sm"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={`${c.flag}-${c.code}`} value={c.code}>
                      {c.code} {c.flag}
                    </option>
                  ))}
                </select>
                <input
                  id="whatsappNumber"
                  type="tel"
                  inputMode="numeric"
                  required
                  autoComplete="tel-national"
                  placeholder="9876543210"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  className="h-12 min-w-0 flex-1 rounded-xl border border-[#E9EDF3] bg-white px-4 text-base text-[#172033] placeholder:text-[#94A3B8] transition focus:border-[#5277E8] focus:outline-none focus:ring-4 focus:ring-[#5277E8]/10 sm:text-sm"
                />
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              loading={submitting}
              className="w-full"
            >
              {submitting ? "Preparing Studio..." : "Continue to Recording"}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </Button>

            <p className="text-center text-xs text-[#94A3B8]">
              By continuing, you agree to share your testimonial with AIFM (
              <Link href="/privacy" className="text-[#5277E8] hover:underline">
                Privacy
              </Link>
              ).
            </p>
          </form>
        </motion.div>
      </main>

      <Footer />
    </div>
  );
}
