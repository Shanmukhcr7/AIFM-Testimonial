export function CinematicBackground() {
  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-white"
      aria-hidden="true"
    >
      {/* Subtle soft blue abstract shape */}
      <div className="absolute -top-40 right-[-8%] h-[460px] w-[460px] rounded-full bg-[#EAF0FF]/80 blur-[90px]" />
      {/* Subtle soft lavender abstract shape */}
      <div className="absolute top-[38%] -left-32 h-[420px] w-[420px] rounded-full bg-[#F1EEFF]/80 blur-[90px]" />
    </div>
  );
}
