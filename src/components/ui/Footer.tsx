import Link from "next/link";
import { AifmLogo } from "./AifmLogo";
import { BRAND } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[#E9EDF3] bg-[#F8FAFC] py-7">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 text-center sm:flex-row sm:px-6 sm:text-left">
        <div className="flex items-center gap-3">
          <AifmLogo size="sm" showSubtitle={false} />
          <span className="text-xs text-[#94A3B8]">
            © {new Date().getFullYear()} {BRAND.name}
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-[#64748B]">
          <Link href="/privacy" className="transition-colors hover:text-[#172033]">
            Privacy Policy
          </Link>
          <Link href="/start" className="transition-colors hover:text-[#172033]">
            Share Your Story
          </Link>
          <Link href="/admin" className="transition-colors hover:text-[#172033]">
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
