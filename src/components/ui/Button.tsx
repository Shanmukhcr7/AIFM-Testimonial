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
        "bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] text-white shadow-lg shadow-[#3B82F6]/25 hover:shadow-[#3B82F6]/40 hover:brightness-110 active:scale-[0.99]",
      secondary:
        "bg-[#171B3A] text-white border border-white/15 hover:bg-[#1f254f] hover:border-[#3B82F6]/40",
      outline:
        "bg-transparent text-white border border-white/20 hover:border-[#3B82F6] hover:bg-[#3B82F6]/10",
      ghost: "bg-transparent text-white/75 hover:text-white hover:bg-white/5",
      danger:
        "bg-red-600/90 text-white hover:bg-red-600 shadow-lg shadow-red-600/20",
    }[variant];

    const sizes = {
      sm: "h-9 px-3.5 text-xs rounded-lg gap-1.5",
      md: "h-11 px-5 text-sm rounded-xl gap-2",
      lg: "h-13 px-7 text-base rounded-xl gap-2.5",
    }[size];

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center font-medium tracking-wide transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#08090D] disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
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
