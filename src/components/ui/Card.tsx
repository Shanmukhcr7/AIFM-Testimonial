import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-white/10 bg-[#0F1222]/90 shadow-xl shadow-black/40 backdrop-blur-sm",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
