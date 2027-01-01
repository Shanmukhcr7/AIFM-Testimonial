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
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#08090D] px-4 text-center text-white">
      <AlertTriangle className="h-10 w-10 text-amber-400" />
      <h1 className="mt-4 font-[family-name:var(--font-ropa-sans)] text-2xl font-bold">
        SOMETHING WENT WRONG
      </h1>
      <p className="mt-2 max-w-md text-sm text-white/65">
        An unexpected error occurred in AIFM Student Stories. Your saved recordings
        remain safe.
      </p>
      <div className="mt-6 flex gap-3">
        <Button onClick={() => reset()}>Try Again</Button>
        <Link href="/">
          <Button variant="secondary">Return Home</Button>
        </Link>
      </div>
    </div>
  );
}
