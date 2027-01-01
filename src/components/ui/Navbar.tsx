import Link from "next/link";
import { AifmLogo } from "./AifmLogo";

interface NavbarProps {
  rightSlot?: React.ReactNode;
}

export function Navbar({ rightSlot }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#E9EDF3] bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <AifmLogo size="sm" />
        <div className="flex items-center gap-5">
          {rightSlot ?? (
            <nav className="flex items-center gap-5 text-sm font-medium text-[#64748B]">
              <Link
                href="/privacy"
                className="transition-colors hover:text-[#172033]"
              >
                Privacy
              </Link>
              <Link
                href="/admin"
                className="transition-colors hover:text-[#172033]"
              >
                Studio Admin
              </Link>
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
