"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { AlertCircle, ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { CinematicBackground } from "@/components/ui/CinematicBackground";
import { Button } from "@/components/ui/Button";
import { COUNTRY_CODES } from "@/lib/constants";
import { saveStudentSession } from "@/lib/student-session-client";

export function StartForm() {
  const router = useRouter();
  const [studentName, setStudentName] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [promotionalConsent, setPromotionalConsent] = useState(true);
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
      setError(
        "Please enter a valid WhatsApp number (6–15 digits, without country code)."
      );
      return;
    }
    if (!consentAccepted) {
      setError("Please accept the recording consent statement to continue.");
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
          consentAccepted,
          promotionalConsent,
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
    <div className="relative flex min-h-screen flex-col">
      <CinematicBackground />
      <Navbar
        rightSlot={
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] transition-colors hover:text-[#172033]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
        }
      />

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-5 py-12 sm:px-6 sm:py-16">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <div className="mb-8">
            <h1 className="font-[family-name:var(--font-ropa-sans)] text-3xl font-normal tracking-tight text-[#172033] sm:text-4xl">
              Let&apos;s Get To Know You.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B] sm:text-base">
              First, tell us a little about yourself before we begin.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                <span>{error}</span>
              </div>
            )}

            {/* Full Name */}
            <div>
              <label
                htmlFor="studentName"
                className="mb-2 block text-sm font-medium text-[#172033]"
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

            {/* Country Code & WhatsApp Number */}
            <div>
              <label
                htmlFor="whatsappNumber"
                className="mb-2 block text-sm font-medium text-[#172033]"
              >
                WhatsApp Number
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <select
                  aria-label="Country calling code"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="h-12 rounded-xl border border-[#E9EDF3] bg-white px-3.5 text-base text-[#172033] transition focus:border-[#5277E8] focus:outline-none focus:ring-4 focus:ring-[#5277E8]/10 sm:w-44 sm:text-sm"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={`${c.flag}-${c.code}`} value={c.code}>
                      {c.code} ({c.country})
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
                  className="h-12 flex-1 rounded-xl border border-[#E9EDF3] bg-white px-4 text-base text-[#172033] placeholder:text-[#94A3B8] transition focus:border-[#5277E8] focus:outline-none focus:ring-4 focus:ring-[#5277E8]/10 sm:text-sm"
                />
              </div>
            </div>

            {/* Minimal Consent Section */}
            <div className="space-y-4 rounded-2xl border border-[#E9EDF3] bg-[#F8FAFC] p-4 sm:p-5">
              <label className="flex cursor-pointer items-start gap-3">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={consentAccepted}
                  onClick={() => setConsentAccepted((v) => !v)}
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                    consentAccepted
                      ? "border-[#5277E8] bg-[#5277E8] text-white"
                      : "border-[#CBD5E1] bg-white text-transparent"
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
                <span className="text-xs leading-relaxed text-[#172033]">
                  I agree to record and submit my testimonial videos to AIFM. I
                  understand that my recordings will be stored securely and may be
                  used for AIFM promotional and educational purposes, subject to the
                  permissions I provide.
                </span>
              </label>

              <div className="border-t border-[#E9EDF3] pt-3.5">
                <label className="flex cursor-pointer items-start gap-3">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={promotionalConsent}
                    onClick={() => setPromotionalConsent((v) => !v)}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                      promotionalConsent
                        ? "border-[#5277E8] bg-[#5277E8] text-white"
                        : "border-[#CBD5E1] bg-white text-transparent"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-xs leading-relaxed text-[#64748B]">
                    <strong className="font-medium text-[#172033]">
                      Optional promotional permission:
                    </strong>{" "}
                    Allow AIFM to feature my testimonial on official AIFM channels.
                  </span>
                </label>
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
              By continuing, you agree to our{" "}
              <Link href="/privacy" className="text-[#5277E8] hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
          </form>
        </motion.div>
      </main>

      <Footer />
    </div>
  );
}
