import Link from "next/link";
import { cn } from "@/lib/utils";

interface AifmLogoProps {
  href?: string;
  showSubtitle?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function AifmLogo({
  href = "/",
  showSubtitle = true,
  size = "md",
  className,
}: AifmLogoProps) {
  const sizes = {
    sm: { box: "h-8 w-8", text: "text-lg", sub: "text-[10px]" },
    md: { box: "h-10 w-10", text: "text-xl", sub: "text-[11px]" },
    lg: { box: "h-12 w-12", text: "text-2xl", sub: "text-xs" },
  }[size];

  const content = (
    <div className={cn("inline-flex items-center gap-3 group", className)}>
      <div
        className={cn(
          sizes.box,
          "relative flex items-center justify-center rounded-xl bg-gradient-to-br from-[#3B82F6] to-[#8B5CF6] p-[1px] shadow-lg shadow-[#3B82F6]/20 transition-transform duration-300 group-hover:scale-105"
        )}
      >
        <div className="flex h-full w-full items-center justify-center rounded-[11px] bg-[#08090D]">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-5 w-5 text-white"
            aria-hidden="true"
          >
            <path
              d="M4 7.5C4 6.11929 5.11929 5 6.5 5H13.5C14.8807 5 16 6.11929 16 7.5V16.5C16 17.8807 14.8807 19 13.5 19H6.5C5.11929 19 4 17.8807 4 16.5V7.5Z"
              stroke="url(#aifmLogoGrad)"
              strokeWidth="1.75"
            />
            <path
              d="M16 10L20.5 7.5V16.5L16 14V10Z"
              stroke="url(#aifmLogoGrad)"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <circle cx="10" cy="12" r="2.2" fill="#3B82F6" />
            <defs>
              <linearGradient
                id="aifmLogoGrad"
                x1="4"
                y1="5"
                x2="20.5"
                y2="19"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#3B82F6" />
                <stop offset="1" stopColor="#8B5CF6" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={cn(
            sizes.text,
            "font-bold tracking-[0.16em] text-white font-[family-name:var(--font-ropa-sans)]"
          )}
        >
          AIFM
        </span>
        {showSubtitle && (
          <span
            className={cn(
              sizes.sub,
              "mt-1 font-medium tracking-[0.22em] text-[#8B5CF6] uppercase"
            )}
          >
            Student Stories
          </span>
        )}
      </div>
    </div>
  );

  if (!href) return content;

  return (
    <Link href={href} aria-label="AIFM Student Stories Home">
      {content}
    </Link>
  );
}
