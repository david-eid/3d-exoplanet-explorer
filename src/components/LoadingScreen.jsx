export default function LoadingScreen({ visible }) {
  return (
    <div
      className={`pointer-events-none fixed inset-0 z-50 grid place-items-center bg-black transition-opacity duration-1000 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
      aria-hidden={!visible}
    >
      <div className="w-[min(28rem,82vw)] text-center">
        <div className="mx-auto mb-6 h-1.5 overflow-hidden rounded-full border border-cyan-300/25 bg-white/10">
          <div className="h-full w-2/3 animate-loading-bar rounded-full bg-cyan-200 shadow-[0_0_28px_rgba(125,211,252,0.85)]" />
        </div>
        <p className="text-sm font-semibold uppercase tracking-[0.28em] text-cyan-100">
          Loading Exoplanet System...
        </p>
      </div>
    </div>
  );
}
