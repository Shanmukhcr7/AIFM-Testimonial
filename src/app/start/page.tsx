"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { CinematicBackground } from "@/components/ui/CinematicBackground";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { COUNTRY_CODES } from "@/lib/constants";
import { saveStudentSession } from "@/lib/student-session-client";

export default function StartPage() {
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
      setError("Please enter a valid WhatsApp number (6–15 digits, without country code).");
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
            className="inline-flex items-center gap-1.5 text-xs font-medium text-white/60 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>
        }
      />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-10 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <div className="mb-6 text-center">
            <p className="text-xs font-medium tracking-[0.22em] text-[#8B5CF6] uppercase">
              Step 1 of 3 — Creator Details
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-ropa-sans)] text-3xl font-bold tracking-wide text-white sm:text-4xl">
              TELL US WHO YOU ARE
            </h1>
            <p className="mt-2 text-sm text-white/65">
              Enter your details below to receive your unique AIFM submission ID
              and enter the recording studio.
            </p>
          </div>

          <Card className="p-6 sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-sm text-red-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{error}</span>
                </div>
              )}

              {/* Full Name */}
              <div>
                <label
                  htmlFor="studentName"
                  className="mb-2 block text-xs font-semibold tracking-wider text-white/80 uppercase"
                >
                  Full Name <span className="text-[#3B82F6]">*</span>
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40" />
                  <input
                    id="studentName"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="e.g., Rahul Kumar"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    className="h-12 w-full rounded-xl border border-white/15 bg-[#08090D] pr-4 pl-10 text-sm text-white placeholder:text-white/35 focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/30"
                  />
                </div>
              </div>

              {/* Country Code & WhatsApp Number */}
              <div>
                <label
                  htmlFor="whatsappNumber"
                  className="mb-2 block text-xs font-semibold tracking-wider text-white/80 uppercase"
                >
                  WhatsApp Number <span className="text-[#3B82F6]">*</span>
                </label>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <select
                    aria-label="Country calling code"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="h-12 rounded-xl border border-white/15 bg-[#08090D] px-3.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/30 sm:w-48"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={`${c.flag}-${c.code}`} value={c.code}>
                        {c.code} ({c.country})
                      </option>
                    ))}
                  </select>
                  <div className="relative flex-1">
                    <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40" />
                    <input
                      id="whatsappNumber"
                      type="tel"
                      inputMode="numeric"
                      required
                      autoComplete="tel-national"
                      placeholder="9876543210"
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      className="h-12 w-full rounded-xl border border-white/15 bg-[#08090D] pr-4 pl-10 text-sm text-white placeholder:text-white/35 focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/30"
                    />
                  </div>
                </div>
                <p className="mt-1.5 text-xs text-white/45">
                  Used only by the AIFM team to verify your submission and follow up
                  personally.
                </p>
              </div>

              {/* Required Consent */}
              <div className="space-y-4 rounded-xl border border-white/10 bg-[#08090D]/80 p-4">
                <label className="flex cursor-pointer items-start gap-3">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={consentAccepted}
                    onClick={() => setConsentAccepted((v) => !v)}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition ${
                      consentAccepted
                        ? "border-[#3B82F6] bg-[#3B82F6] text-white"
                        : "border-white/30 bg-transparent text-transparent"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-xs leading-relaxed text-white/85">
                    I agree to record and submit my testimonial videos to AIFM. I
                    understand that my recordings will be stored securely and may be
                    used for AIFM promotional and educational purposes, subject to the
                    permissions I provide.{" "}
                    <span className="text-[#3B82F6]">*</span>
                  </span>
                </label>

                <div className="border-t border-white/10 pt-3">
                  <label className="flex cursor-pointer items-start gap-3">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={promotionalConsent}
                      onClick={() => setPromotionalConsent((v) => !v)}
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition ${
                        promotionalConsent
                          ? "border-[#8B5CF6] bg-[#8B5CF6] text-white"
                          : "border-white/30 bg-transparent text-transparent"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-xs leading-relaxed text-white/70">
                      <strong className="text-white/90">
                        Optional Promotional Permission:
                      </strong>{" "}
                      I allow AIFM to feature my testimonial clips on AIFM&apos;s
                      official website, social media channels, and showcases. (You can
                      leave this unchecked if you prefer internal review only.)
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
                {submitting ? "Creating Studio Session..." : "ENTER RECORDING STUDIO"}
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </Button>

              <p className="flex items-center justify-center gap-1.5 text-center text-xs text-white/45">
                <ShieldCheck className="h-3.5 w-3.5 text-[#3B82F6]" />
                Protected by AIFM&apos;s{" "}
                <Link href="/privacy" className="text-[#3B82F6] hover:underline">
                  Privacy Policy
                </Link>
              </p>
            </form>
          </Card>
        </motion.div>
      </main>

      <Footer />
    </div>
  );
}
