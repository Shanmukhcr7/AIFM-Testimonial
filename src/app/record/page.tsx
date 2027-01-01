import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { RecordingStudio } from "@/components/studio/RecordingStudio";

export const dynamic = "force-dynamic";

export default function RecordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#08090D] text-white">
          <Loader2 className="h-8 w-8 animate-spin text-[#3B82F6]" />
          <p className="mt-3 text-sm text-white/60">Loading Recording Studio...</p>
        </div>
      }
    >
      <RecordingStudio />
    </Suspense>
  );
}
