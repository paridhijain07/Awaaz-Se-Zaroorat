import React, { useMemo, useState } from "react";
import {
  Flame,
  Users,
  HeartHandshake,
  ShieldAlert,
  Volume2,
  ThumbsUp,
  Clock,
  Activity,
  ListFilter,
  ChevronLeft,
  Sparkles,
  CheckCircle2,
  PackageCheck,
} from "lucide-react";

function shortTimeAgo(iso) {
  if (!iso) return "";
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export default function ReliefSidebar({
  open,
  pins,
  selectedPinId,
  speakingPinId,
  onClose,
  onSelectPin,
  onQuickConfirm,
  onSpeakPin,
}) {
  const [tab, setTab] = useState("priority");

  const telemetry = useMemo(() => {
    const openPins = pins.filter((p) => p.effectiveStatus === "open" || p.effectiveStatus === "partial");
    const peopleMin = openPins.reduce((acc, p) => acc + (p.countMin || 2), 0);
    const peopleMax = openPins.reduce((acc, p) => acc + (p.countMax || p.countMin || 3), 0);
    const vulnerableSpots = openPins.filter(
      (p) => p.groups?.includes("children") || p.groups?.includes("elderly") || p.needs?.includes("medical")
    ).length;

    let itemsDelivered = 0;
    for (const p of pins) {
      for (const d of p.deliveries || []) {
        itemsDelivered += (d.blankets || 0) + (d.food || 0) + (d.warmClothes || 0);
      }
    }
    const servedCount = pins.filter((p) => p.effectiveStatus === "served").length;
    return { openCount: openPins.length, peopleMin, peopleMax, vulnerableSpots, itemsDelivered, servedCount };
  }, [pins]);

  const sortedPins = useMemo(() => {
    return [...pins]
      .filter((p) => p.effectiveStatus !== "cleared")
      .sort((a, b) => {
        const rank = { open: 0, partial: 0, claimed: 1, served: 2 };
        const diff = (rank[a.effectiveStatus] ?? 3) - (rank[b.effectiveStatus] ?? 3);
        if (diff !== 0) return diff;
        return (b.priorityScore || 0) - (a.priorityScore || 0);
      });
  }, [pins]);

  const activityFeed = useMemo(() => {
    const events = [];
    for (const p of pins) {
      if (p.createdAt) {
        events.push({
          id: `${p.pinId}-create`,
          at: p.createdAt,
          type: "report",
          pin: p,
          title: `${p.reportedBy?.name || "Volunteer"} voice-reported ${p.areaName}`,
          detail: `${p.countMin ?? "?"}–${p.countMax ?? "?"} people · ${(p.needs || []).join(", ")}`,
        });
      }
      for (const [idx, c] of (p.confirmations || []).entries()) {
        events.push({
          id: `${p.pinId}-conf-${idx}`,
          at: c.at,
          type: "confirm",
          pin: p,
          title: `${c.name} confirmed ${p.areaName}`,
          detail: `Confidence boosted to ${Math.round((p.confidence || 0.4) * 100)}%`,
        });
      }
      for (const [idx, d] of (p.deliveries || []).entries()) {
        const items = [
          d.blankets ? `${d.blankets} blankets` : null,
          d.food ? `${d.food} food` : null,
          d.warmClothes ? `${d.warmClothes} warm clothes` : null,
        ]
          .filter(Boolean)
          .join(" + ");
        events.push({
          id: `${p.pinId}-del-${idx}`,
          at: d.at,
          type: "delivery",
          pin: p,
          title: `${d.name} delivered ${items || "relief"} at ${p.areaName}`,
          detail: d.note || "Partial relief logged",
        });
      }
      if (p.activeClaim?.claimedAt) {
        events.push({
          id: `${p.pinId}-claim`,
          at: p.activeClaim.claimedAt,
          type: "claim",
          pin: p,
          title: `${p.activeClaim.name} claimed ${p.areaName}`,
          detail: `Auto-expires in ${p.claimMinutesLeft}m`,
        });
      }
      if (p.servedAt) {
        events.push({
          id: `${p.pinId}-served`,
          at: p.servedAt,
          type: "served",
          pin: p,
          title: `${p.servedBy?.name || "Volunteer"} marked ${p.areaName} Served`,
          detail: "All reported needs covered tonight",
        });
      }
    }
    return events.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).slice(0, 18);
  }, [pins]);

  if (!open) return null;

  return (
    <aside className="fixed left-0 top-[61px] bottom-0 z-[950] flex w-[88vw] max-w-[355px] flex-col border-r border-slate-800/90 bg-[#0B1120]/94 shadow-2xl shadow-black/60 backdrop-blur-xl">
      {/* Header + Collapse */}
      <div className="flex items-center justify-between border-b border-slate-800/90 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-400" />
          </span>
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-200">
            Tonight’s Indore Dispatch
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Collapse Feed"
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:text-white"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      {/* Live Impact Telemetry Strip */}
      <div className="grid grid-cols-2 gap-2 border-b border-slate-800/90 bg-slate-950/40 p-3">
        <div className="rounded-xl border border-orange-500/25 bg-gradient-to-br from-orange-500/12 to-slate-900/90 p-2.5">
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-orange-300">
            <Users className="h-3 w-3" /> Uncovered Tonight
          </div>
          <div className="font-mono-num mt-1 text-base font-extrabold text-white">
            ~{telemetry.peopleMin}–{telemetry.peopleMax}
          </div>
          <div className="text-[10px] text-slate-400">across {telemetry.openCount} active spots</div>
        </div>

        <div className="rounded-xl border border-rose-500/25 bg-gradient-to-br from-rose-500/12 to-slate-900/90 p-2.5">
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-rose-300">
            <ShieldAlert className="h-3 w-3" /> Urgent Alerts
          </div>
          <div className="font-mono-num mt-1 text-base font-extrabold text-white">
            {telemetry.vulnerableSpots} spots
          </div>
          <div className="text-[10px] text-slate-400">kids, elderly, or medical</div>
        </div>

        <div className="rounded-xl border border-emerald-500/20 bg-slate-900/80 px-2.5 py-2 flex items-center justify-between">
          <span className="text-[10px] font-semibold text-slate-400">Items Delivered</span>
          <span className="font-mono-num text-xs font-extrabold text-emerald-300">
            {telemetry.itemsDelivered}
          </span>
        </div>

        <div className="rounded-xl border border-sky-500/20 bg-slate-900/80 px-2.5 py-2 flex items-center justify-between">
          <span className="text-[10px] font-semibold text-slate-400">Spots Served</span>
          <span className="font-mono-num text-xs font-extrabold text-sky-300">{telemetry.servedCount}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-1 border-b border-slate-800/80 p-2">
        <button
          type="button"
          onClick={() => setTab("priority")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
            tab === "priority"
              ? "bg-amber-400 text-slate-950 shadow-sm"
              : "text-slate-400 hover:bg-slate-900 hover:text-white"
          }`}
        >
          <ListFilter className="h-3.5 w-3.5" /> Priority Queue
        </button>
        <button
          type="button"
          onClick={() => setTab("activity")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
            tab === "activity"
              ? "bg-amber-400 text-slate-950 shadow-sm"
              : "text-slate-400 hover:bg-slate-900 hover:text-white"
          }`}
        >
          <Activity className="h-3.5 w-3.5" /> Live Activity
        </button>
      </div>

      {/* Scrollable Feed */}
      <div className="flex-1 space-y-2 overflow-y-auto p-3 pb-24">
        {tab === "priority" ? (
          sortedPins.map((pin) => {
            const selected = pin.pinId === selectedPinId;
            const confPct = Math.round((pin.confidence || 0.4) * 100);
            const status = pin.effectiveStatus;
            const stripeColor =
              status === "served"
                ? "bg-emerald-500"
                : status === "claimed"
                ? "bg-blue-500"
                : status === "partial"
                ? "bg-teal-400"
                : pin.isFaded
                ? "bg-slate-600"
                : pin.urgency === "high"
                ? "bg-orange-500"
                : "bg-amber-400";

            return (
              <div
                key={pin.pinId}
                onClick={() => onSelectPin(pin)}
                className={`group relative cursor-pointer overflow-hidden rounded-2xl border p-3 pl-4 transition ${
                  selected
                    ? "border-amber-400 bg-slate-900 shadow-lg shadow-amber-500/10"
                    : "border-slate-800/90 bg-slate-900/70 hover:border-slate-700 hover:bg-slate-900"
                } ${pin.isFaded ? "opacity-65 hover:opacity-100" : ""}`}
              >
                <span className={`absolute left-0 top-0 bottom-0 w-1 ${stripeColor}`} />

                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-extrabold text-white group-hover:text-amber-300">
                      {pin.areaName}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                      <span className="font-mono-num font-bold text-slate-200">
                        {pin.countMin == null
                          ? "Some"
                          : pin.countMin === pin.countMax
                          ? `${pin.countMin}`
                          : `${pin.countMin}–${pin.countMax}`}{" "}
                        people
                      </span>
                      <span>·</span>
                      <span>{shortTimeAgo(pin.lastActivityAt)}</span>
                    </div>
                  </div>

                  {status === "claimed" ? (
                    <span className="font-mono-num inline-flex shrink-0 items-center gap-1 rounded-lg bg-blue-500/20 px-2 py-0.5 text-[10px] font-bold text-blue-300">
                      <Clock className="h-2.5 w-2.5" /> {pin.claimMinutesLeft}m
                    </span>
                  ) : status === "served" ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      <CheckCircle2 className="h-2.5 w-2.5" /> Served
                    </span>
                  ) : (
                    <span className="font-mono-num shrink-0 rounded-lg bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                      P{pin.priorityScore}
                    </span>
                  )}
                </div>

                {/* Chips */}
                <div className="mt-2 flex flex-wrap gap-1">
                  {status === "partial" && (
                    <span className="rounded-md bg-teal-500/20 px-1.5 py-0.5 text-[10px] font-bold text-teal-300">
                      ½ Helped
                    </span>
                  )}
                  {(pin.groups || []).map((g) => (
                    <span
                      key={g}
                      className="rounded-md bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold capitalize text-rose-300"
                    >
                      {g}
                    </span>
                  ))}
                  {(pin.needs || []).map((n) => (
                    <span
                      key={n}
                      className="rounded-md bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold capitalize text-amber-200"
                    >
                      {n}
                    </span>
                  ))}
                </div>

                {/* Confidence bar + Quick Actions */}
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <div className="flex flex-1 items-center gap-1.5">
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full ${
                          confPct >= 65 ? "bg-emerald-400" : confPct >= 35 ? "bg-amber-400" : "bg-slate-500"
                        }`}
                        style={{ width: `${confPct}%` }}
                      />
                    </div>
                    <span className="font-mono-num text-[10px] text-slate-400">{confPct}%</span>
                  </div>

                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => onSpeakPin(pin)}
                      title="Listen in Hindi"
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border text-xs transition ${
                        speakingPinId === pin.pinId
                          ? "border-amber-400 bg-amber-400 text-slate-950"
                          : "border-slate-700 bg-slate-950 text-slate-300 hover:border-amber-400/60 hover:text-amber-300"
                      }`}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                    {(status === "open" || status === "partial") && (
                      <button
                        type="button"
                        onClick={() => onQuickConfirm(pin.pinId)}
                        title="Quick Confirm"
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 text-[10px] font-bold text-amber-300 hover:bg-amber-500/20"
                      >
                        <ThumbsUp className="h-3 w-3" /> Confirm
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="space-y-2">
            {activityFeed.map((ev) => {
              const Icon =
                ev.type === "delivery"
                  ? PackageCheck
                  : ev.type === "served"
                  ? CheckCircle2
                  : ev.type === "claim"
                  ? Clock
                  : ev.type === "confirm"
                  ? Sparkles
                  : Flame;
              const iconColor =
                ev.type === "delivery"
                  ? "text-teal-400 bg-teal-500/15"
                  : ev.type === "served"
                  ? "text-emerald-400 bg-emerald-500/15"
                  : ev.type === "claim"
                  ? "text-blue-400 bg-blue-500/15"
                  : ev.type === "confirm"
                  ? "text-amber-400 bg-amber-500/15"
                  : "text-orange-400 bg-orange-500/15";

              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onSelectPin(ev.pin)}
                  className="flex w-full items-start gap-2.5 rounded-2xl border border-slate-800/80 bg-slate-900/70 p-2.5 text-left transition hover:border-slate-700 hover:bg-slate-900"
                >
                  <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${iconColor}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold leading-snug text-slate-100">{ev.title}</div>
                    <div className="mt-0.5 truncate text-[11px] text-slate-400">{ev.detail}</div>
                    <div className="font-mono-num mt-1 text-[10px] text-slate-500">{shortTimeAgo(ev.at)}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
