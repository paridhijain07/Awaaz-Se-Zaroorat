import React, { useEffect, useState } from "react";
import { X, Route, Package, Clock, Navigation, CheckCircle2, Eraser, Volume2 } from "lucide-react";

const TRANSPORT_DEFAULTS = {
  car: { blankets: 8, food: 6 },
  two_wheeler: { blankets: 3, food: 4 },
  on_foot: { blankets: 2, food: 2 },
};

const START_PRESETS = [
  { id: "vijay_nagar", label: "Vijay Nagar Square", lat: 22.7533, lng: 75.8937 },
  { id: "rajwada", label: "Rajwada Circle", lat: 22.7196, lng: 75.8577 },
  { id: "palasia", label: "Palasia Square", lat: 22.7244, lng: 75.8839 },
  { id: "bhawarkua", label: "Bhawarkua Square", lat: 22.6922, lng: 75.8676 },
  { id: "station", label: "Indore Junction Station", lat: 22.717, lng: 75.8685 },
];

export default function TrunkPlannerDrawer({
  open,
  volunteer,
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
  const [startId, setStartId] = useState(volunteer?.zone || "vijay_nagar");
  const [blankets, setBlankets] = useState(TRANSPORT_DEFAULTS[volunteer?.transport]?.blankets ?? 8);
  const [food, setFood] = useState(TRANSPORT_DEFAULTS[volunteer?.transport]?.food ?? 6);
  const [warmClothes, setWarmClothes] = useState(0);
  const [timeBudget, setTimeBudget] = useState(60);

  useEffect(() => {
    if (volunteer?.zone && START_PRESETS.some((p) => p.id === volunteer.zone)) {
      setStartId(volunteer.zone);
    }
    const defaults = TRANSPORT_DEFAULTS[volunteer?.transport];
    if (defaults) {
      setBlankets(defaults.blankets);
      setFood(defaults.food);
    }
  }, [volunteer?.zone, volunteer?.transport]);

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
    <div className="fixed inset-x-0 bottom-0 z-[1150] flex max-h-[85vh] flex-col rounded-t-3xl border-t border-white/[0.1] bg-[#13161C]/98 shadow-2xl shadow-black/80 backdrop-blur-xl sm:inset-x-auto sm:left-4 sm:bottom-4 sm:top-[72px] sm:max-h-none sm:w-[400px] sm:rounded-3xl sm:border">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E89143]">
            Route Planner
          </div>
          <h2 className="font-serif-brand mt-1 text-[22px] font-medium text-[#F4F1EA]">My Trunk Tonight</h2>
          <p className="mt-0.5 text-xs text-[#9B968D]">
            Enter what you’re carrying for an optimal 2–3 stop Indore run.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] text-[#9B968D] hover:text-[#F4F1EA]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        <form onSubmit={handlePlan} className="space-y-3 rounded-2xl border border-white/[0.07] bg-[#181C24] p-4">
          <label className="block text-xs font-medium text-[#C5C0B6]">
            Starting point
            <select
              value={startId}
              onChange={(e) => setStartId(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3 text-xs font-medium text-[#F4F1EA]"
            >
              {START_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-3 gap-2">
            <label className="block text-[11px] font-medium text-[#9B968D]">
              Blankets
              <input
                type="number"
                min={0}
                max={50}
                value={blankets}
                onChange={(e) => setBlankets(e.target.value)}
                className="font-mono-num mt-1 h-10 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-2.5 text-sm text-[#F4F1EA]"
              />
            </label>
            <label className="block text-[11px] font-medium text-[#9B968D]">
              Food Packs
              <input
                type="number"
                min={0}
                max={100}
                value={food}
                onChange={(e) => setFood(e.target.value)}
                className="font-mono-num mt-1 h-10 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-2.5 text-sm text-[#F4F1EA]"
              />
            </label>
            <label className="block text-[11px] font-medium text-[#9B968D]">
              Warm Clothes
              <input
                type="number"
                min={0}
                max={50}
                value={warmClothes}
                onChange={(e) => setWarmClothes(e.target.value)}
                className="font-mono-num mt-1 h-10 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-2.5 text-sm text-[#F4F1EA]"
              />
            </label>
          </div>

          <div>
            <div className="text-[11px] font-medium text-[#9B968D]">Time available</div>
            <div className="mt-1.5 grid grid-cols-4 gap-1.5">
              {[30, 45, 60, 90].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTimeBudget(m)}
                  className={`font-mono-num rounded-xl border py-1.5 text-xs font-medium transition ${
                    timeBudget === m
                      ? "border-[#E89143] bg-[#E89143]/15 text-[#F4B678]"
                      : "border-white/[0.08] bg-[#0C0E12] text-[#847F76]"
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
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#E89143] text-sm font-semibold text-[#0C0E12] transition hover:bg-[#F4B678] disabled:opacity-50"
          >
            <Route className="h-4 w-4" />
            {loading ? "Optimizing route…" : "Plan Night Run"}
          </button>
        </form>

        {plan && (
          <div className="space-y-3">
            {plan.stops.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.08] bg-[#181C24] p-4 text-center text-xs text-[#9B968D]">
                No open spots match this inventory & time window.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 divide-x divide-white/[0.07] rounded-2xl border border-white/[0.08] bg-[#181C24] py-3 text-center">
                  <div>
                    <div className="font-mono-num text-sm font-semibold text-[#F4F1EA]">
                      {plan.summary.peopleCoveredMin}–{plan.summary.peopleCoveredMax}
                    </div>
                    <div className="mt-0.5 text-[10px] text-[#847F76]">People</div>
                  </div>
                  <div>
                    <div className="font-mono-num text-sm font-semibold text-[#F4F1EA]">
                      ~{plan.summary.estimatedMinutes}m
                    </div>
                    <div className="mt-0.5 text-[10px] text-[#847F76]">{plan.summary.totalDistanceKm} km</div>
                  </div>
                  <div>
                    <div className="font-mono-num text-sm font-semibold text-[#E89143]">
                      {plan.summary.allocation.blanketsUsed}B · {plan.summary.allocation.foodUsed}F
                    </div>
                    <div className="mt-0.5 text-[10px] text-[#847F76]">Trunk used</div>
                  </div>
                </div>

                <div className="space-y-2">
                  {plan.stops.map((stop) => (
                    <button
                      key={stop.pinId}
                      type="button"
                      onClick={() => onSelectStopPin(stop.pinId)}
                      className="w-full rounded-2xl border border-white/[0.08] bg-[#181C24] p-3.5 text-left transition hover:border-white/20"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <span className="font-mono-num mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E89143] text-xs font-bold text-[#0C0E12]">
                            {stop.order}
                          </span>
                          <div>
                            <div className="text-sm font-semibold text-[#F4F1EA]">{stop.areaName}</div>
                            <div className="mt-0.5 text-[11px] text-[#9B968D]">{stop.reason}</div>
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
                            className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition ${
                              speakingPinId === stop.pinId
                                ? "bg-[#E89143] text-[#0C0E12]"
                                : "text-[#9B968D] hover:bg-white/[0.06] hover:text-[#F4F1EA]"
                            }`}
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </span>
                          <span className="font-mono-num text-[11px] text-[#847F76]">
                            {stop.suggestedEtaMinutes}m
                          </span>
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center gap-3 pl-8 text-[11px] text-[#C5C0B6]">
                        <span className="inline-flex items-center gap-1">
                          <Package className="h-3 w-3 text-[#E89143]" />
                          {[
                            stop.dropItems.blankets ? `${stop.dropItems.blankets} blankets` : null,
                            stop.dropItems.food ? `${stop.dropItems.food} food` : null,
                            stop.dropItems.warmClothes ? `${stop.dropItems.warmClothes} warm clothes` : null,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </span>
                        <span className="text-[#6B675F]">· {stop.travelMinutes}m drive</span>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={claiming}
                    onClick={() => onClaimEntireRun(plan.stops)}
                    className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#F4F1EA] text-xs font-semibold text-[#0C0E12] transition hover:bg-[#E89143] disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {claiming ? "Claiming stops…" : `Claim All ${plan.stops.length} Stops`}
                  </button>
                  <button
                    type="button"
                    onClick={onClearPlan}
                    title="Clear route"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.1] text-[#9B968D] hover:text-[#F4F1EA]"
                  >
                    <Eraser className="h-4 w-4" />
                  </button>
                </div>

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
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-[#181C24] text-xs font-medium text-[#E5E0D5] transition hover:bg-[#202530]"
                    >
                      <Navigation className="h-3.5 w-3.5 text-[#E89143]" />
                      <span>Open {plan.stops.length}-Stop Route in Google Maps</span>
                    </a>
                  );
                })()}

                <p className="flex items-center justify-center gap-1 text-[11px] text-[#6B675F]">
                  <Clock className="h-3 w-3" /> Staggered auto-expiring ETAs prevent ghost claims.
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
