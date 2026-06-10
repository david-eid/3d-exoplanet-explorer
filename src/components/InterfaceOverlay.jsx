function StatRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/10 py-2.5 last:border-b-0">
      <span className="text-xs uppercase tracking-[0.18em] text-slate-400">{label}</span>
      <span className="text-right text-sm font-semibold text-slate-100">{value}</span>
    </div>
  );
}

function HabitabilityMeter({ score }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-[0.18em] text-slate-400">
        <span>Habitability</span>
        <span className="text-cyan-100">{score}/100</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-cyan-300 via-emerald-300 to-amber-200 shadow-[0_0_18px_rgba(125,211,252,0.75)] transition-[width] duration-700"
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

export default function InterfaceOverlay({
  launched,
  selectedPlanet,
  planets,
  onLaunch,
  onSelectPlanet,
  analysisVisible,
  onAnalyze,
}) {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 text-white sm:p-6 lg:p-8">
      <section
        className={`max-w-2xl transition-all duration-700 ${
          launched ? "translate-y-0 opacity-100" : "translate-y-4 opacity-100"
        }`}
      >
        <div className="pointer-events-auto rounded-lg border border-white/15 bg-white/[0.07] p-5 shadow-2xl shadow-black/35 backdrop-blur-xl sm:p-7">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.32em] text-cyan-200">
            Real-time WebGL mission console
          </p>
          <h1 className="max-w-xl text-4xl font-semibold leading-tight text-white sm:text-5xl lg:text-6xl">
            3D Exoplanet Explorer
          </h1>
          <p className="mt-4 max-w-lg text-base leading-7 text-slate-300 sm:text-lg">
            Explore distant worlds through real-time WebGL visualization
          </p>
          {!launched && (
            <button
              className="mt-7 rounded-md border border-cyan-200/45 bg-cyan-200 px-5 py-3 text-sm font-bold uppercase tracking-[0.18em] text-slate-950 shadow-[0_0_30px_rgba(103,232,249,0.35)] transition hover:-translate-y-0.5 hover:bg-white focus:outline-none focus:ring-2 focus:ring-cyan-200"
              type="button"
              onClick={onLaunch}
            >
              Launch Exploration
            </button>
          )}
        </div>
      </section>

      <section
        className={`grid gap-4 transition-all duration-700 lg:grid-cols-[minmax(18rem,24rem)_minmax(22rem,30rem)] lg:items-end lg:justify-between ${
          launched ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none translate-y-8 opacity-0"
        }`}
      >
        <div className="order-2 rounded-lg border border-white/15 bg-slate-950/45 p-3 shadow-2xl shadow-black/30 backdrop-blur-xl lg:order-1">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
            {planets.map((planet) => {
              const isSelected = planet.id === selectedPlanet.id;
              return (
                <button
                  key={planet.id}
                  className={`rounded-md border p-3 text-left transition hover:-translate-y-0.5 hover:border-cyan-200/60 hover:bg-white/10 ${
                    isSelected
                      ? "border-cyan-200/70 bg-cyan-200/15 shadow-[0_0_22px_rgba(103,232,249,0.18)]"
                      : "border-white/10 bg-white/[0.04]"
                  }`}
                  type="button"
                  onClick={() => onSelectPlanet(planet)}
                >
                  <span className="block text-sm font-semibold text-slate-100">{planet.name}</span>
                  <span className="mt-1 block text-xs text-slate-400">{planet.distance}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="order-1 rounded-lg border border-white/15 bg-slate-950/50 p-5 shadow-2xl shadow-black/35 backdrop-blur-xl lg:order-2">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-200">Selected Planet</p>
              <h2 className="mt-2 text-2xl font-semibold text-white">{selectedPlanet.name}</h2>
            </div>
            <button
              className="rounded-md border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-cyan-100 transition hover:border-cyan-200/60 hover:bg-cyan-200/15 focus:outline-none focus:ring-2 focus:ring-cyan-200"
              type="button"
              onClick={onAnalyze}
            >
              Analyze Planet
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <StatRow label="Distance" value={selectedPlanet.distance} />
              <StatRow label="Temperature" value={selectedPlanet.temperature} />
              <StatRow label="Radius" value={selectedPlanet.radius} />
              <StatRow label="Discovered" value={selectedPlanet.discoveryYear} />
            </div>
            <div className="rounded-md border border-white/10 bg-black/20 p-4">
              <HabitabilityMeter score={selectedPlanet.habitabilityScore} />
              <div className={`grid transition-all duration-500 ${analysisVisible ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                <p className="mt-4 overflow-hidden text-sm leading-6 text-slate-300">
                  {selectedPlanet.analysis}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
