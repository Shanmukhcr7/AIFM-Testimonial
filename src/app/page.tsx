import Link from "next/link";
import {
  Camera,
  CheckCircle2,
  Clock,
  Film,
  Lock,
  Mic,
  Play,
  Shield,
  Sparkles,
  Sun,
  Video,
} from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { CinematicBackground } from "@/components/ui/CinematicBackground";
import { Card } from "@/components/ui/Card";
import { BRAND } from "@/lib/constants";
import { ResumeBanner } from "@/components/studio/ResumeBanner";

const HIGHLIGHTS = [
  { icon: Film, label: "Five questions" },
  { icon: Video, label: "Five individual video recordings" },
  { icon: Clock, label: "Approx. 4–5 minutes" },
  { icon: Sparkles, label: "No special preparation required" },
];

const INSTRUCTIONS = [
  {
    step: "01",
    icon: Mic,
    title: "Find a quiet place with good lighting.",
    desc: "Natural light or a soft front light helps your story look crisp and clear.",
  },
  {
    step: "02",
    icon: Camera,
    title: "Keep your camera at eye level.",
    desc: "Frame yourself comfortably from the chest up in portrait or landscape.",
  },
  {
    step: "03",
    icon: Sun,
    title: "Speak naturally and confidently.",
    desc: "There is no script required — just share your authentic AIFM journey.",
  },
  {
    step: "04",
    icon: Film,
    title: "Answer all five questions.",
    desc: "Each question is recorded individually and saved securely as you go.",
  },
  {
    step: "05",
    icon: CheckCircle2,
    title: "Review your recordings before submission.",
    desc: "You can preview and retake any answer before your final submission.",
  },
];

export default function WelcomePage() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <CinematicBackground />
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-5xl px-4 pt-12 pb-16 sm:px-6 sm:pt-20 sm:pb-24">
          <ResumeBanner />

          <div className="text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#3B82F6]/30 bg-[#171B3A]/70 px-4 py-1.5 text-xs font-medium tracking-[0.2em] text-[#3B82F6] uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[#3B82F6]" />
              {BRAND.platform}
            </div>

            <p className="mb-4 text-xs font-medium tracking-[0.28em] text-[#8B5CF6] uppercase sm:text-sm">
              {BRAND.tagline}
            </p>

            <h1 className="mx-auto max-w-3xl font-[family-name:var(--font-ropa-sans)] text-4xl font-bold tracking-tight text-white sm:text-6xl lg:text-7xl">
              EVERY CREATOR HAS A{" "}
              <span className="bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] bg-clip-text text-transparent">
                STORY.
              </span>
            </h1>

            <div className="mx-auto mt-6 max-w-2xl space-y-3 text-base leading-relaxed text-white/75 sm:text-lg">
              <p>
                You&apos;ve imagined, experimented and created. Now it&apos;s time
                to share your journey.
              </p>
              <p>
                Tell us how your experience with AI filmmaking helped you
                transform ideas into cinematic creations.
              </p>
            </div>

            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                href="/start"
                className="inline-flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] px-8 text-sm font-semibold tracking-[0.12em] text-white uppercase shadow-xl shadow-[#3B82F6]/25 transition-all duration-200 hover:brightness-110 hover:shadow-[#3B82F6]/40 active:scale-[0.99] sm:w-auto"
              >
                <Play className="h-4 w-4 fill-current" />
                START YOUR TESTIMONIAL
              </Link>
            </div>

            {/* Secondary Info Pills */}
            <div className="mx-auto mt-12 grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {HIGHLIGHTS.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-center gap-2.5 rounded-xl border border-white/10 bg-[#0F1222]/80 px-4 py-3 text-xs font-medium text-white/80"
                >
                  <item.icon className="h-4 w-4 shrink-0 text-[#3B82F6]" />
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Instructions Section */}
        <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-6">
          <Card className="p-6 sm:p-10">
            <div className="mb-8 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-medium tracking-[0.22em] text-[#8B5CF6] uppercase">
                  Studio Guidelines
                </p>
                <h2 className="mt-2 font-[family-name:var(--font-ropa-sans)] text-2xl font-bold tracking-wide text-white sm:text-3xl">
                  BEFORE YOU BEGIN
                </h2>
              </div>
              <p className="text-sm text-white/60">
                Quick tips for a studio-quality recording
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {INSTRUCTIONS.map((item) => (
                <div
                  key={item.step}
                  className="group rounded-xl border border-white/10 bg-[#08090D]/70 p-5 transition-colors hover:border-[#3B82F6]/40"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#171B3A] text-[#3B82F6]">
                      <item.icon className="h-4 w-4" />
                    </div>
                    <span className="font-[family-name:var(--font-ropa-sans)] text-xs font-bold tracking-widest text-white/30">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-white/60">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>

            {/* Privacy Notice */}
            <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-xl border border-[#3B82F6]/20 bg-[#171B3A]/40 p-5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#3B82F6]/15 text-[#3B82F6]">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">
                    Your Privacy &amp; Consent Matter
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-white/65">
                    Your recordings are stored privately for AIFM review. Promotional
                    usage is optional and requires your explicit permission.
                  </p>
                </div>
              </div>
              <Link
                href="/privacy"
                className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-[#3B82F6] hover:underline"
              >
                <Shield className="h-3.5 w-3.5" />
                Read Privacy Policy
              </Link>
            </div>
          </Card>
        </section>
      </main>

      <Footer />
    </div>
  );
}
