import Link from "next/link";
import { ArrowRight, Clock, Film, MessageSquare } from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { CinematicBackground } from "@/components/ui/CinematicBackground";
import { ResumeBanner } from "@/components/studio/ResumeBanner";

export default function WelcomePage() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <CinematicBackground />
      <Navbar />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 py-16 text-center sm:px-6 sm:py-24">
        <div className="w-full">
          <ResumeBanner />
        </div>

        <span className="inline-flex items-center rounded-full border border-[#E9EDF3] bg-[#F5F7FB] px-3.5 py-1 text-xs font-medium text-[#5277E8]">
          AIFM Student Stories
        </span>

        <h1 className="mt-6 font-[family-name:var(--font-ropa-sans)] text-4xl font-normal tracking-tight text-[#172033] sm:text-6xl">
          Every Creator Has A Story.
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-[#64748B] sm:text-lg">
          You&apos;ve imagined, experimented and created. Now it&apos;s time to
          share your AI filmmaking journey with us.
        </p>

        <div className="mt-9">
          <Link
            href="/start"
            className="inline-flex h-12 items-center justify-center gap-2.5 rounded-xl bg-[#5277E8] px-7 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:bg-[#4366D6] hover:-translate-y-0.5 active:translate-y-0"
          >
            Share Your Story
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Three minimal info items with subtle dividers */}
        <div className="mt-14 flex flex-wrap items-center justify-center gap-y-4 text-xs font-medium text-[#64748B] sm:gap-x-0">
          <div className="flex items-center gap-2 px-5">
            <MessageSquare className="h-4 w-4 text-[#5277E8]" />
            <span>5 Questions</span>
          </div>
          <span className="hidden h-4 w-px bg-[#E9EDF3] sm:inline-block" />
          <div className="flex items-center gap-2 px-5">
            <Film className="h-4 w-4 text-[#5277E8]" />
            <span>Video Testimonials</span>
          </div>
          <span className="hidden h-4 w-px bg-[#E9EDF3] sm:inline-block" />
          <div className="flex items-center gap-2 px-5">
            <Clock className="h-4 w-4 text-[#5277E8]" />
            <span>A Few Minutes</span>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
