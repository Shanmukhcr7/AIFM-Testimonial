import Link from "next/link";
import { AifmLogo } from "./AifmLogo";
import { BRAND } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-white/10 bg-[#08090D] py-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 text-center sm:flex-row sm:px-6 sm:text-left">
        <div className="flex flex-col items-center gap-2 sm:items-start">
          <AifmLogo size="sm" showSubtitle={false} />
          <p className="text-xs tracking-[0.18em] text-white/50 uppercase">
            {BRAND.tagline}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-white/50">
          <Link href="/privacy" className="transition-colors hover:text-white">
            Privacy Policy
          </Link>
          <Link href="/start" className="transition-colors hover:text-white">
            Start Testimonial
          </Link>
          <Link href="/admin" className="transition-colors hover:text-white">
            Admin Studio
          </Link>
          <span>© {new Date().getFullYear()} {BRAND.name}. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}
