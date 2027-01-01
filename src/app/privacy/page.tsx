import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { CinematicBackground } from "@/components/ui/CinematicBackground";
import { Card } from "@/components/ui/Card";

export default function PrivacyPage() {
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
            Home
          </Link>
        }
      />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6">
        <Card className="p-6 sm:p-10">
          <div className="mb-8 flex items-center gap-3 border-b border-white/10 pb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3B82F6]/15 text-[#3B82F6]">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-[#8B5CF6] uppercase">
                AIFM Student Stories
              </p>
              <h1 className="font-[family-name:var(--font-ropa-sans)] text-2xl font-bold text-white sm:text-3xl">
                PRIVACY &amp; CONSENT POLICY
              </h1>
            </div>
          </div>

          <div className="space-y-6 text-sm leading-relaxed text-white/75">
            <section>
              <h2 className="text-base font-semibold text-white">
                1. Information We Collect
              </h2>
              <p className="mt-2">
                When you submit a testimonial on AIFM Student Stories, we collect your
                full name, WhatsApp phone number (with country calling code), your
                consent preferences, and the five individual video recordings you
                create in the studio.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-white">
                2. Why Recordings Are Collected
              </h2>
              <p className="mt-2">
                Your video testimonials are collected to document your AI filmmaking
                learning experience at AIFM, gather authentic feedback, and — only if
                you grant optional promotional permission — showcase student stories.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-white">
                3. Where Recordings Are Stored
              </h2>
              <p className="mt-2">
                Submission metadata is stored securely on the AIFM server.
                Your five video recordings are uploaded directly to private AIFM
                folders in Google Drive. Student folders are never made publicly
                accessible by default.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-white">
                4. Who Can Access Your Data
              </h2>
              <p className="mt-2">
                Only authorized AIFM administrators can access submitted testimonials
                and contact details through the protected AIFM Admin Dashboard. Other
                students and public visitors cannot view, browse, or access your
                recordings or personal details.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-white">
                5. How Promotional Permission Works
              </h2>
              <p className="mt-2">
                Recording consent is required to submit your testimonial for review.
                Promotional use permission is optional and separately selectable on the
                student information form. If you do not opt in to promotional use, your
                recordings will be used solely for internal AIFM review.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-white">
                6. How to Request Deletion
              </h2>
              <p className="mt-2">
                You may request removal of your video recordings and submission record
                at any time by contacting the AIFM team via WhatsApp and providing your
                Submission ID (for example, <code className="text-[#3B82F6]">AIFM-2027-000001</code>).
              </p>
            </section>
          </div>
        </Card>
      </main>

      <Footer />
    </div>
  );
}
