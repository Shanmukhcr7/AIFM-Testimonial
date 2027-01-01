import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      loading = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const variants = {
      primary:
        "bg-[#5277E8] text-white shadow-sm hover:bg-[#4366D6] active:scale-[0.99]",
      secondary:
        "bg-[#F5F7FB] text-[#172033] border border-[#E9EDF3] hover:bg-[#EAF0FF] hover:border-[#5277E8]/30",
      outline:
        "bg-white text-[#172033] border border-[#E9EDF3] hover:bg-[#F8FAFC] hover:border-[#CBD5E1]",
      ghost:
        "bg-transparent text-[#64748B] hover:text-[#172033] hover:bg-[#F5F7FB]",
      danger:
        "bg-red-600 text-white shadow-sm hover:bg-red-700 active:scale-[0.99]",
    }[variant];

    const sizes = {
      sm: "h-9 px-3.5 text-xs rounded-lg gap-1.5",
      md: "h-11 px-5 text-sm rounded-xl gap-2",
      lg: "h-12 px-6 text-sm rounded-xl gap-2",
    }[size];

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5277E8]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
          variants,
          sizes,
          className
        )}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
