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
    sm: { box: "h-8 w-8", text: "text-base", sub: "text-[10px]" },
    md: { box: "h-9 w-9", text: "text-lg", sub: "text-[11px]" },
    lg: { box: "h-11 w-11", text: "text-xl", sub: "text-xs" },
  }[size];

  const content = (
    <div className={cn("inline-flex items-center gap-2.5 group", className)}>
      <div
        className={cn(
          sizes.box,
          "flex items-center justify-center rounded-xl border border-[#E9EDF3] bg-[#EAF0FF] transition-transform duration-200 group-hover:scale-[1.03]"
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-4.5 w-4.5 text-[#5277E8]"
          aria-hidden="true"
        >
          <rect
            x="3.5"
            y="5.5"
            width="12.5"
            height="13"
            rx="2.5"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path
            d="M16 9.8L20.5 7.4V16.6L16 14.2V9.8Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={cn(
            sizes.text,
            "font-semibold tracking-[0.14em] text-[#172033] font-[family-name:var(--font-ropa-sans)]"
          )}
        >
          AIFM
        </span>
        {showSubtitle && (
          <span
            className={cn(
              sizes.sub,
              "mt-0.5 font-medium tracking-[0.06em] text-[#64748B]"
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
