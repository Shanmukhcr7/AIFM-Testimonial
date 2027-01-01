import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { CinematicBackground } from "@/components/ui/CinematicBackground";

export default function PrivacyPage() {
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
            Home
          </Link>
        }
      />

      <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-12 sm:px-6 sm:py-16">
        <div className="mb-10 border-b border-[#E9EDF3] pb-6">
          <p className="text-xs font-medium tracking-[0.16em] text-[#5277E8] uppercase">
            AIFM Student Stories
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-ropa-sans)] text-3xl font-normal text-[#172033] sm:text-4xl">
            Privacy &amp; Consent Policy
          </h1>
        </div>

        <div className="space-y-8 text-sm leading-relaxed text-[#64748B]">
          <section>
            <h2 className="text-base font-semibold text-[#172033]">
              1. Information We Collect
            </h2>
            <p className="mt-2">
              When you submit a testimonial on AIFM Student Stories, we collect your
              full name, WhatsApp phone number (with country calling code), your
              consent preferences, and the five video recordings you create.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[#172033]">
              2. Why Recordings Are Collected
            </h2>
            <p className="mt-2">
              Your video testimonials are collected to document your AI filmmaking
              learning experience at AIFM, gather authentic feedback, and — only if
              you grant optional promotional permission — showcase student stories.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[#172033]">
              3. Where Recordings Are Stored
            </h2>
            <p className="mt-2">
              Submission metadata and your testimonial video are stored securely in
              private AIFM folders in Google Drive. Student folders are never made
              publicly accessible by default.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[#172033]">
              4. Who Can Access Your Data
            </h2>
            <p className="mt-2">
              Only authorized AIFM team members can review submitted testimonials and
              contact details. Public visitors cannot browse or access your
              recordings.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[#172033]">
              5. How Promotional Permission Works
            </h2>
            <p className="mt-2">
              Recording consent is required to submit your testimonial for review.
              Promotional use permission is optional and separately selectable on the
              student information form.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[#172033]">
              6. How to Request Deletion
            </h2>
            <p className="mt-2">
              You may request removal of your video recordings and submission record
              at any time by contacting the AIFM team via WhatsApp with your
              Submission ID.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
