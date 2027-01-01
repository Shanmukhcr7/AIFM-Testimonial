"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("AIFM Application Error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white px-4 text-center text-[#172033]">
      <AlertTriangle className="h-9 w-9 text-amber-500" />
      <h1 className="mt-4 font-[family-name:var(--font-ropa-sans)] text-2xl font-normal">
        Something went wrong
      </h1>
      <p className="mt-2 max-w-md text-sm text-[#64748B]">
        An unexpected error occurred in AIFM Student Stories. Your saved
        recordings remain safe.
      </p>
      <div className="mt-6 flex gap-3">
        <Button onClick={() => reset()}>Try Again</Button>
        <Link href="/">
          <Button variant="outline">Return Home</Button>
        </Link>
      </div>
    </div>
  );
}
