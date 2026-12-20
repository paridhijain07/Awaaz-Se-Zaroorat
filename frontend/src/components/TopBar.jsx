import React, { useEffect, useRef, useState } from "react";
import {
  ThermometerSnowflake,
  Route,
  RotateCcw,
  LogOut,
  PanelLeft,
  Megaphone,
  Lock,
  Unlock,
  Cloud,
  MoreHorizontal,
  Award,
  Shield,
} from "lucide-react";
import BrandLogo from "./BrandLogo.jsx";

export default function TopBar({
  volunteer,
  myProfile,
  myScore,
  onOpenImpact,
  tempCelsius,
  weatherLive,
  coldWaveActive,
  onToggleColdWave,
  privacyShield,
  onTogglePrivacyShield,
  mode,
  onOpenAwsStack,
  onOpenCoordinator,
  onOpenNightBrief,
  stats,
  sidebarOpen,
  onToggleSidebar,
  onOpenPlanner,
  onResetSeed,
  onLogout,
  plannerActive,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [menuOpen]);

  return (
    <header className="relative z-[1000] flex h-14 items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0C0E12]/92 px-3 backdrop-blur-xl sm:px-4">
      {/* Left: Sidebar Toggle + Brand + Quiet Weather Pill */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          title={sidebarOpen ? "Hide dispatch panel" : "Open dispatch panel"}
          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
            sidebarOpen
              ? "border-white/15 bg-white/[0.08] text-[#F4F1EA]"
              : "border-white/[0.06] bg-transparent text-[#9B968D] hover:bg-white/[0.05] hover:text-[#F4F1EA]"
          }`}
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo size={34} className="shrink-0" />
          <div className="min-w-0 leading-tight">
            <h1 className="font-serif-brand truncate text-[17px] font-medium text-[#F4F1EA]">
              Awaaz Se Zaroorat
            </h1>
            <div className="flex items-center gap-1.5 text-[11px] text-[#9B968D]">
              <span>Indore</span>
              <span className="opacity-40">·</span>
              <button
                type="button"
                onClick={onToggleColdWave}
                title="Click to simulate a 4°C cold wave"
                className={`inline-flex items-center gap-1 transition hover:text-[#F4F1EA] ${
                  coldWaveActive ? "font-semibold text-[#F4B678]" : ""
                }`}
              >
                <ThermometerSnowflake className="h-3 w-3" />
                <span className="font-mono-num">{tempCelsius}°C</span>
                {coldWaveActive ? (
                  <span>Cold Wave</span>
                ) : weatherLive ? (
                  <span className="opacity-70">Live</span>
                ) : null}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Center: Quiet Live Telemetry Dots (Desktop) */}
      <div className="hidden items-center gap-4 text-xs text-[#9B968D] lg:flex">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#E89143]" />
          <span className="font-mono-num font-semibold text-[#F4F1EA]">{stats.open}</span>
          <span>open</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#4D8DF6]" />
          <span className="font-mono-num font-semibold text-[#F4F1EA]">{stats.claimed}</span>
          <span>claimed</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#3FB979]" />
          <span className="font-mono-num font-semibold text-[#F4F1EA]">{stats.served}</span>
          <span>served</span>
        </div>
      </div>

      {/* Right: Clean Primary Controls + Overflow Menu */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenImpact}
          title="View your Seva Score, badges, and Indore volunteer circles"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E89143]/45 bg-[#E89143]/14 px-3 text-xs font-semibold text-[#F7C78E] shadow-sm shadow-[#E89143]/10 transition hover:border-[#E89143] hover:bg-[#E89143]/22"
        >
          <Award className="h-3.5 w-3.5 text-[#E89143]" />
          <span className="font-mono-num font-bold text-[#F4F1EA]">{myScore ?? 0}</span>
          <span className="text-[#F4B678]">Seva</span>
          {myProfile?.tier?.label && (
            <span className="hidden rounded-md bg-[#0C0E12]/60 px-1.5 py-0.5 text-[10px] font-medium text-[#E5E0D5] xl:inline">
              {myProfile.tier.label}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenNightBrief}
          className="hidden h-9 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-xs font-medium text-[#E5E0D5] transition hover:border-white/15 hover:bg-white/[0.07] sm:inline-flex"
        >
          <Megaphone className="h-3.5 w-3.5 text-[#9B968D]" />
          <span>Night Brief</span>
        </button>

        <button
          type="button"
          onClick={onOpenPlanner}
          className={`hidden h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition sm:inline-flex ${
            plannerActive
              ? "bg-[#E89143] text-[#0C0E12]"
              : "bg-[#F4F1EA] text-[#0C0E12] hover:bg-[#E89143]"
          }`}
        >
          <Route className="h-3.5 w-3.5" />
          <span>My Trunk</span>
        </button>

        {/* Quiet Overflow Popover for Settings & Demo Controls */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="More options"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition ${
              menuOpen
                ? "border-white/20 bg-white/[0.08] text-[#F4F1EA]"
                : "border-white/[0.08] bg-white/[0.03] text-[#9B968D] hover:text-[#F4F1EA]"
            }`}
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-11 z-[1200] w-60 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#13161C]/98 p-1.5 shadow-2xl shadow-black/75 backdrop-blur-xl">
              <div className="px-3 py-2 text-[11px] text-[#9B968D]">
                <div className="font-semibold text-[#F4F1EA]">{volunteer?.name}</div>
                <div className="text-[10px] text-[#6B675F]">{volunteer?.circle || "Indore Volunteer"}</div>
              </div>
              <div className="my-1 h-px bg-white/[0.07]" />

              <button
                type="button"
                onClick={() => {
                  onOpenImpact();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-[#E5E0D5] hover:bg-white/[0.06]"
              >
                <span className="inline-flex items-center gap-2">
                  <Award className="h-3.5 w-3.5 text-[#E89143]" />
                  Impact & Circles
                </span>
                <span className="font-mono-num text-[10px] text-[#F4B678]">{myScore ?? 0} pts</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onTogglePrivacyShield();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-[#E5E0D5] hover:bg-white/[0.06]"
              >
                <span className="inline-flex items-center gap-2">
                  {privacyShield ? (
                    <Lock className="h-3.5 w-3.5 text-[#E89143]" />
                  ) : (
                    <Unlock className="h-3.5 w-3.5 text-[#9B968D]" />
                  )}
                  Fog of Warmth Privacy
                </span>
                <span className="font-mono-num text-[10px] uppercase text-[#9B968D]">
                  {privacyShield ? "ON" : "OFF"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onToggleColdWave();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-[#E5E0D5] hover:bg-white/[0.06]"
              >
                <span className="inline-flex items-center gap-2">
                  <ThermometerSnowflake className="h-3.5 w-3.5 text-[#9B968D]" />
                  Simulate 4°C Cold Wave
                </span>
                <span className="font-mono-num text-[10px] uppercase text-[#9B968D]">
                  {coldWaveActive ? "ON" : "OFF"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenCoordinator();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-[#E5E0D5] hover:bg-white/[0.06]"
              >
                <span className="inline-flex items-center gap-2">
                  <Shield className="h-3.5 w-3.5 text-[#E89143]" />
                  Coordinator Portal
                </span>
                <span className="font-mono-num text-[10px] uppercase text-[#9B968D]">Admin</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenAwsStack();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-[#E5E0D5] hover:bg-white/[0.06]"
              >
                <span className="inline-flex items-center gap-2">
                  <Cloud className="h-3.5 w-3.5 text-[#9B968D]" />
                  AWS Architecture
                </span>
                <span className="font-mono-num text-[10px] uppercase text-[#9B968D]">
                  {mode || "local"}
                </span>
              </button>

              <div className="my-1 h-px bg-white/[0.07]" />

              <button
                type="button"
                onClick={() => {
                  onResetSeed();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-[#E5E0D5] hover:bg-white/[0.06]"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#9B968D]" />
                Reset Indore Demo Data
              </button>

              <button
                type="button"
                onClick={() => {
                  onLogout();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-[#E05A47] hover:bg-white/[0.06]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Switch Volunteer
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
