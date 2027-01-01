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
        "rounded-2xl border border-[#E9EDF3] bg-white shadow-[0_1px_3px_rgba(23,32,51,0.04)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
