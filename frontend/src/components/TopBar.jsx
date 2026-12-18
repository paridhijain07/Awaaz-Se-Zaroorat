import React from "react";
import {
  Flame,
  ThermometerSnowflake,
  Route,
  ShieldCheck,
  RotateCcw,
  LogOut,
  PanelLeft,
  Megaphone,
  Lock,
  Unlock,
  Cloud,
} from "lucide-react";

export default function TopBar({
  volunteer,
  tempCelsius,
  weatherLive,
  coldWaveActive,
  onToggleColdWave,
  privacyShield,
  onTogglePrivacyShield,
  mode,
  onOpenAwsStack,
  onOpenNightBrief,
  stats,
  sidebarOpen,
  onToggleSidebar,
  onOpenPlanner,
  onResetSeed,
  onLogout,
  plannerActive,
}) {
  return (
    <header className="relative z-[1000] flex items-center justify-between gap-2 border-b border-slate-800/90 bg-[#0B1120]/95 px-3 py-2.5 backdrop-blur-md sm:px-4">
      {/* Brand + Sidebar Toggle */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          title={sidebarOpen ? "Hide Dispatch Feed" : "Show Tonight's Dispatch Feed"}
          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
            sidebarOpen
              ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
              : "border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-white"
          }`}
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 shadow-lg shadow-orange-500/25">
          <Flame className="h-5 w-5 text-slate-950" strokeWidth={2.5} />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-sm font-extrabold tracking-tight text-white sm:text-base">
              Awaaz Se Zaroorat
            </h1>

            {/* Interactive Live Weather / Cold-Wave Simulator Pill */}
            <button
              type="button"
              onClick={onToggleColdWave}
              title="Click to simulate a 4°C Cold Wave and see urgency priorities surge"
              className={`hidden items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition sm:inline-flex ${
                coldWaveActive
                  ? "border-cyan-400 bg-cyan-500/20 text-cyan-200 shadow-sm shadow-cyan-500/30"
                  : "border-sky-500/30 bg-sky-500/10 text-sky-300 hover:border-sky-400"
              }`}
            >
              <ThermometerSnowflake className="h-3 w-3" />
              <span>Indore ·</span>
              <span className="font-mono-num">{tempCelsius}°C</span>
              <span className="text-[10px] opacity-80">
                {coldWaveActive ? "· Cold Wave!" : weatherLive ? "· Live" : "· Sim 4°C"}
              </span>
            </button>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="h-3 w-3 text-emerald-400 shrink-0" />
            <span className="truncate">Volunteer: {volunteer?.name}</span>
            <button
              type="button"
              onClick={onOpenAwsStack}
              title="View AWS Serverless Architecture & Privacy Safeguards"
              className="hidden items-center gap-1 rounded-md border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.2 font-mono-num text-[10px] font-bold uppercase text-sky-300 transition hover:bg-sky-500/20 md:inline-flex"
            >
              <Cloud className="h-2.5 w-2.5" /> AWS · {mode || "local"}
            </button>
          </div>
        </div>
      </div>

      {/* Live Quick Stats (Desktop XL) */}
      <div className="hidden items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-1.5 xl:flex">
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
      <div className="flex items-center gap-1.5 shrink-0 sm:gap-2">
        {/* Fog-of-Warmth Privacy Shield Toggle */}
        <button
          type="button"
          onClick={onTogglePrivacyShield}
          title={
            privacyShield
              ? "Fog of Warmth ON: Unclaimed spots show 300m area zones until claimed"
              : "Fog of Warmth OFF: Showing exact landmarks for all spots"
          }
          className={`hidden h-10 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition md:inline-flex ${
            privacyShield
              ? "border-violet-400/50 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25"
              : "border-slate-700 bg-slate-900 text-slate-400 hover:text-white"
          }`}
        >
          {privacyShield ? <Lock className="h-3.5 w-3.5 text-violet-300" /> : <Unlock className="h-3.5 w-3.5" />}
          <span>{privacyShield ? "Privacy Shield" : "Exact View"}</span>
        </button>

        {/* Tonight's AI Dispatch Brief */}
        <button
          type="button"
          onClick={onOpenNightBrief}
          title="Generate Tonight's Spoken Hindi Brief & WhatsApp Group Message"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25 sm:text-sm"
        >
          <Megaphone className="h-4 w-4 text-emerald-300" />
          <span className="hidden sm:inline">Tonight’s Brief</span>
        </button>

        {/* My Trunk Tonight */}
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
          <span className="hidden sm:inline">My Trunk Tonight</span>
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
