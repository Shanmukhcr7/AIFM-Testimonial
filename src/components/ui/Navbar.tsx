import Link from "next/link";
import { AifmLogo } from "./AifmLogo";
import { ShieldCheck } from "lucide-react";

interface NavbarProps {
  rightSlot?: React.ReactNode;
}

export function Navbar({ rightSlot }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-[#08090D]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <AifmLogo size="sm" />
        <div className="flex items-center gap-4">
          {rightSlot ?? (
            <Link
              href="/privacy"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-white/60 transition-colors hover:text-white"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#3B82F6]" />
              <span className="hidden sm:inline">Privacy &amp; Consent</span>
              <span className="sm:hidden">Privacy</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
