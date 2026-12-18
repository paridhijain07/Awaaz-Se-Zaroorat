import React from "react";
import { Flame, ThermometerSnowflake, Route, ShieldCheck, RotateCcw, LogOut } from "lucide-react";

export default function TopBar({
  volunteer,
  tempCelsius,
  mode,
  stats,
  onOpenPlanner,
  onResetSeed,
  onLogout,
  plannerActive,
}) {
  return (
    <header className="relative z-[1000] flex items-center justify-between gap-2 border-b border-slate-800/90 bg-[#0B1120]/95 px-3 py-2.5 backdrop-blur-md sm:px-5">
      {/* Brand */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 shadow-lg shadow-orange-500/25">
          <Flame className="h-5 w-5 text-slate-950" strokeWidth={2.5} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-sm font-extrabold tracking-tight text-white sm:text-base">
              Awaaz Se Zaroorat
            </h1>
            <span className="hidden items-center gap-1 rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold text-sky-300 sm:inline-flex">
              <ThermometerSnowflake className="h-3 w-3" />
              Indore · <span className="font-mono-num">{tempCelsius}°C</span>
            </span>
          </div>
          <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="h-3 w-3 text-emerald-400 shrink-0" />
            <span className="truncate">No photos or names · Volunteer: {volunteer?.name}</span>
            {mode && (
              <span className="hidden rounded bg-slate-800 px-1.5 py-0.2 font-mono-num text-[10px] uppercase text-slate-400 md:inline">
                {mode}
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Live Quick Stats (Desktop) */}
      <div className="hidden items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-1.5 lg:flex">
        <div className="flex items-center gap-1.5 text-xs">
          <span className="h-2 w-2 rounded-full bg-orange-500" />
          <span className="font-mono-num font-bold text-white">{stats.open}</span>
          <span className="text-slate-400">open</span>
        </div>
        <span className="h-3 w-px bg-slate-700" />
        <div className="flex items-center gap-1.5 text-xs">
          <span className="h-2 w-2 rounded-full bg-blue-500" />
          <span className="font-mono-num font-bold text-white">{stats.claimed}</span>
          <span className="text-slate-400">claimed</span>
        </div>
        <span className="h-3 w-px bg-slate-700" />
        <div className="flex items-center gap-1.5 text-xs">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span className="font-mono-num font-bold text-white">{stats.served}</span>
          <span className="text-slate-400">served</span>
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenPlanner}
          className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition sm:px-3.5 sm:text-sm ${
            plannerActive
              ? "bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/25"
              : "border border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
          }`}
        >
          <Route className="h-4 w-4" />
          <span className="hidden xs:inline sm:inline">My Trunk Tonight</span>
          <span className="sm:hidden">Trunk</span>
        </button>

        <button
          type="button"
          onClick={onResetSeed}
          title="Reset Indore Demo Pins"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/90 text-slate-400 transition hover:border-slate-600 hover:text-white"
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onLogout}
          title="Switch Volunteer"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/90 text-slate-400 transition hover:border-slate-600 hover:text-rose-300"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
