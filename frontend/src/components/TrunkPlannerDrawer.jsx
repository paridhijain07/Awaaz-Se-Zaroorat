import React, { useState } from "react";
import { X, Route, Package, Clock, Navigation, CheckCircle2, Sparkles, Eraser, Volume2 } from "lucide-react";

const START_PRESETS = [
  { id: "vijay_nagar", label: "Vijay Nagar Square", lat: 22.7533, lng: 75.8937 },
  { id: "rajwada", label: "Rajwada Circle", lat: 22.7196, lng: 75.8577 },
  { id: "palasia", label: "Palasia Square", lat: 22.7244, lng: 75.8839 },
  { id: "bhawarkua", label: "Bhawarkua Square", lat: 22.6922, lng: 75.8676 },
  { id: "station", label: "Indore Junction Station", lat: 22.717, lng: 75.8685 },
];

export default function TrunkPlannerDrawer({
  open,
  plan,
  loading,
  claiming,
  speakingPinId,
  onSpeakStop,
  onClose,
  onGeneratePlan,
  onClaimEntireRun,
  onClearPlan,
  onSelectStopPin,
}) {
  const [startId, setStartId] = useState("vijay_nagar");
  const [blankets, setBlankets] = useState(8);
  const [food, setFood] = useState(6);
  const [warmClothes, setWarmClothes] = useState(0);
  const [timeBudget, setTimeBudget] = useState(60);

  if (!open) return null;

  const handlePlan = (e) => {
    e.preventDefault();
    const preset = START_PRESETS.find((p) => p.id === startId) || START_PRESETS[0];
    onGeneratePlan({
      startLat: preset.lat,
      startLng: preset.lng,
      blankets: Number(blankets) || 0,
      food: Number(food) || 0,
      warmClothes: Number(warmClothes) || 0,
      timeBudgetMinutes: Number(timeBudget) || 60,
    });
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-[1150] flex max-h-[85vh] flex-col rounded-t-3xl border-t border-amber-500/40 bg-[#0F172A]/98 shadow-2xl shadow-black/80 backdrop-blur-xl sm:inset-x-auto sm:left-4 sm:bottom-4 sm:top-20 sm:max-h-none sm:w-[420px] sm:rounded-3xl sm:border">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
        <div>
          <div className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
            <Sparkles className="h-3 w-3" /> Smart Night-Run Dispatch
          </div>
          <h2 className="mt-1.5 text-lg font-extrabold text-white">My Trunk Tonight</h2>
          <p className="text-xs text-slate-400">
            Tell us what you have — we’ll plan the highest-impact 2–3 stops in Indore.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-400 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        <form onSubmit={handlePlan} className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-3.5">
          <label className="block text-xs font-semibold text-slate-300">
            Starting Point (Indore)
            <select
              value={startId}
              onChange={(e) => setStartId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white"
            >
              {START_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-3 gap-2">
            <label className="block text-[11px] font-semibold text-slate-300">
              Blankets
              <input
                type="number"
                min={0}
                max={50}
                value={blankets}
                onChange={(e) => setBlankets(e.target.value)}
                className="font-mono-num mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white"
              />
            </label>
            <label className="block text-[11px] font-semibold text-slate-300">
              Food Packs
              <input
                type="number"
                min={0}
                max={100}
                value={food}
                onChange={(e) => setFood(e.target.value)}
                className="font-mono-num mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white"
              />
            </label>
            <label className="block text-[11px] font-semibold text-slate-300">
              Warm Clothes
              <input
                type="number"
                min={0}
                max={50}
                value={warmClothes}
                onChange={(e) => setWarmClothes(e.target.value)}
                className="font-mono-num mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white"
              />
            </label>
          </div>

          <div>
            <div className="text-[11px] font-semibold text-slate-300">Available Time</div>
            <div className="mt-1.5 grid grid-cols-4 gap-1.5">
              {[30, 45, 60, 90].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTimeBudget(m)}
                  className={`font-mono-num rounded-xl border py-1.5 text-xs font-bold transition ${
                    timeBudget === m
                      ? "border-amber-400 bg-amber-400/20 text-amber-200"
                      : "border-slate-700 bg-slate-950 text-slate-400"
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-300 disabled:opacity-50"
          >
            <Route className="h-4 w-4" />
            {loading ? "Optimizing Route..." : "Plan Optimal Night Run"}
          </button>
        </form>

        {/* Planned Route Result */}
        {plan && (
          <div className="space-y-3">
            {plan.stops.length === 0 ? (
              <div className="rounded-2xl border border-slate-700 bg-slate-900 p-4 text-center text-xs text-slate-300">
                No open pins match your current trunk inventory and time budget. Try adding blankets or increasing time.
              </div>
            ) : (
              <>
                {/* Impact Summary */}
                <div className="grid grid-cols-3 gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-center">
                  <div>
                    <div className="font-mono-num text-base font-extrabold text-white">
                      {plan.summary.peopleCoveredMin}–{plan.summary.peopleCoveredMax}
                    </div>
                    <div className="text-[10px] font-semibold uppercase text-amber-200">People Helped</div>
                  </div>
                  <div>
                    <div className="font-mono-num text-base font-extrabold text-white">
                      ~{plan.summary.estimatedMinutes}m
                    </div>
                    <div className="text-[10px] font-semibold uppercase text-amber-200">
                      {plan.summary.totalDistanceKm} km
                    </div>
                  </div>
                  <div>
                    <div className="font-mono-num text-base font-extrabold text-white">
                      {plan.summary.allocation.blanketsUsed}B / {plan.summary.allocation.foodUsed}F
                    </div>
                    <div className="text-[10px] font-semibold uppercase text-amber-200">Trunk Used</div>
                  </div>
                </div>

                {/* Ordered Stop Cards */}
                <div className="space-y-2.5">
                  {plan.stops.map((stop) => (
                    <button
                      key={stop.pinId}
                      type="button"
                      onClick={() => onSelectStopPin(stop.pinId)}
                      className="w-full rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5 text-left transition hover:border-amber-500/50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono-num flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-black text-slate-950">
                            {stop.order}
                          </span>
                          <div>
                            <div className="text-sm font-extrabold text-white">{stop.areaName}</div>
                            <div className="text-[11px] text-amber-300/90">{stop.reason}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSpeakStop(stop);
                            }}
                            title="Listen in Hindi"
                            className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition ${
                              speakingPinId === stop.pinId
                                ? "border-amber-400 bg-amber-400 text-slate-950"
                                : "border-slate-700 bg-slate-950 text-amber-300 hover:border-amber-400"
                            }`}
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </span>
                          <span className="font-mono-num shrink-0 rounded-lg bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
                            ETA {stop.suggestedEtaMinutes}m
                          </span>
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-800/90 px-2 py-1">
                          <Package className="h-3 w-3 text-amber-400" />
                          Drop:{" "}
                          {[
                            stop.dropItems.blankets ? `${stop.dropItems.blankets} blankets` : null,
                            stop.dropItems.food ? `${stop.dropItems.food} food` : null,
                            stop.dropItems.warmClothes ? `${stop.dropItems.warmClothes} warm clothes` : null,
                          ]
                            .filter(Boolean)
                            .join(" + ")}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-800/90 px-2 py-1 text-slate-400">
                          <Navigation className="h-3 w-3 text-sky-400" /> {stop.travelMinutes}m drive
                        </span>
                      </div>
                    </button>
                  ))}
                </div>

                {/* One-Tap Batch Claim */}
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={claiming}
                    onClick={() => onClaimEntireRun(plan.stops)}
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-500 text-sm font-extrabold text-white shadow-lg shadow-blue-500/25 transition hover:bg-blue-400 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {claiming ? "Claiming Stops..." : `Claim Entire Run (${plan.stops.length} Stops)`}
                  </button>
                  <button
                    type="button"
                    onClick={onClearPlan}
                    title="Clear Route"
                    className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-400 hover:text-white"
                  >
                    <Eraser className="h-4 w-4" />
                  </button>
                </div>

                {/* 1-Tap Multi-Stop Google Maps Route */}
                {(() => {
                  const lastStop = plan.stops[plan.stops.length - 1];
                  const midWaypoints = plan.stops
                    .slice(0, -1)
                    .map((s) => `${s.lat},${s.lng}`)
                    .join("|");
                  const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${plan.start.lat},${plan.start.lng}&destination=${lastStop.lat},${lastStop.lng}${
                    midWaypoints ? `&waypoints=${encodeURIComponent(midWaypoints)}` : ""
                  }&travelmode=driving`;
                  return (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/15 text-xs font-extrabold text-sky-200 transition hover:bg-sky-500/25"
                    >
                      <Navigation className="h-3.5 w-3.5 text-sky-400" />
                      <span>Open {plan.stops.length}-Stop Route in Google Maps</span>
                    </a>
                  );
                })()}

                <p className="flex items-center justify-center gap-1 text-[11px] text-slate-400">
                  <Clock className="h-3 w-3 text-blue-400" /> Staggered auto-expiring ETAs prevent ghost claims.
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
