import React, { useMemo, useState } from "react";
import {
  Volume2,
  ThumbsUp,
  Clock,
  ChevronLeft,
  CheckCircle2,
  PackageCheck,
  Sparkles,
  Flame,
  Award,
  ChevronRight,
  Search,
  HeartPulse,
  Utensils,
  BedDouble,
  Shirt,
} from "lucide-react";

function shortTimeAgo(iso) {
  if (!iso) return "";
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (mins < 60) return `${mins}m`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.round(hrs / 24)}d`;
}

const NEED_ICON = {
  blankets: BedDouble,
  food: Utensils,
  "warm clothes": Shirt,
  medical: HeartPulse,
};

export default function ReliefSidebar({
  open,
  volunteer,
  myProfile,
  pins,
  selectedPinId,
  speakingPinId,
  onClose,
  onOpenImpact,
  onSelectPin,
  onQuickConfirm,
  onSpeakPin,
}) {
  const [tab, setTab] = useState("priority");
  const [searchQuery, setSearchQuery] = useState("");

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
    const q = searchQuery.trim().toLowerCase();
    return [...pins]
      .filter((p) => p.effectiveStatus !== "cleared")
      .filter((p) => {
        if (!q) return true;
        const haystack = [
          p.areaName,
          ...(p.needs || []),
          ...(p.groups || []),
          p.effectiveStatus,
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => {
        const rank = { open: 0, partial: 0, claimed: 1, served: 2 };
        const diff = (rank[a.effectiveStatus] ?? 3) - (rank[b.effectiveStatus] ?? 3);
        if (diff !== 0) return diff;
        return (b.priorityScore || 0) - (a.priorityScore || 0);
      });
  }, [pins, searchQuery]);

  const activityFeed = useMemo(() => {
    const events = [];
    for (const p of pins) {
      if (p.createdAt) {
        events.push({
          id: `${p.pinId}-create`,
          at: p.createdAt,
          type: "report",
          pin: p,
          title: `${p.reportedBy?.name || "Volunteer"} reported ${p.areaName}`,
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
          detail: `Confidence ${Math.round((p.confidence || 0.4) * 100)}%`,
        });
      }
      for (const [idx, d] of (p.deliveries || []).entries()) {
        const items = [
          d.blankets ? `${d.blankets} blankets` : null,
          d.food ? `${d.food} meals` : null,
          d.warmClothes ? `${d.warmClothes} warm clothes` : null,
        ]
          .filter(Boolean)
          .join(", ");
        events.push({
          id: `${p.pinId}-del-${idx}`,
          at: d.at,
          type: "delivery",
          pin: p,
          title: `${d.name} delivered ${items || "aid"} · ${p.areaName}`,
          detail: d.note || "Partial delivery",
        });
      }
      if (p.activeClaim?.claimedAt) {
        events.push({
          id: `${p.pinId}-claim`,
          at: p.activeClaim.claimedAt,
          type: "claim",
          pin: p,
          title: `${p.activeClaim.name} claimed ${p.areaName}`,
          detail: `Expires in ${p.claimMinutesLeft}m`,
        });
      }
      if (p.servedAt) {
        events.push({
          id: `${p.pinId}-served`,
          at: p.servedAt,
          type: "served",
          pin: p,
          title: `${p.servedBy?.name || "Volunteer"} served ${p.areaName}`,
          detail: "Completed tonight",
        });
      }
    }
    return events.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).slice(0, 18);
  }, [pins]);

  if (!open) return null;

  return (
    <aside className="glass-panel animate-slide-left fixed left-3 top-[68px] bottom-4 z-[950] flex w-[calc(100vw-24px)] max-w-[354px] flex-col overflow-hidden rounded-3xl">
      {/* Header */}
      <div className="flex items-start justify-between px-4 pt-4 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#E89143] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#E89143]" />
            </span>
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9B968D]">
              Live Indore Dispatch
            </h2>
          </div>
          <p className="font-serif-brand mt-1 text-[21px] font-medium leading-tight text-[#F4F1EA]">
            ~{telemetry.peopleMin}–{telemetry.peopleMax} people uncovered
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Collapse panel"
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-[#9B968D] transition hover:bg-white/[0.08] hover:text-[#F4F1EA]"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      {/* Telemetry Strip */}
      <div className="mx-4 grid grid-cols-3 divide-x divide-white/[0.07] rounded-2xl border border-white/[0.07] bg-[#0B0E14]/75 py-2.5 text-center">
        <div>
          <div className="font-mono-num text-sm font-semibold text-[#F4F1EA]">{telemetry.vulnerableSpots}</div>
          <div className="mt-0.5 text-[10px] text-[#847F76]">Urgent</div>
        </div>
        <div>
          <div className="font-mono-num text-sm font-semibold text-[#F4F1EA]">{telemetry.itemsDelivered}</div>
          <div className="mt-0.5 text-[10px] text-[#847F76]">Items Given</div>
        </div>
        <div>
          <div className="font-mono-num text-sm font-semibold text-[#3FB979]">{telemetry.servedCount}</div>
          <div className="mt-0.5 text-[10px] text-[#847F76]">Served</div>
        </div>
      </div>

      {/* Highlighted Volunteer Seva Score & Circles Card */}
      <button
        type="button"
        onClick={onOpenImpact}
        className="group mx-4 mt-2.5 rounded-2xl border border-[#E89143]/35 bg-gradient-to-r from-[#E89143]/15 via-[#171B24]/90 to-[#141820]/90 p-3 text-left transition hover:border-[#E89143]/75 active:scale-[0.99]"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E89143]/20 text-[#E89143]">
              <Award className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-[#F4F1EA]">
                {myProfile?.name || volunteer?.name} ·{" "}
                <span className="font-mono-num text-[#F5BC82]">{myProfile?.sevaScore ?? 0} Seva</span>
              </div>
              <div className="truncate text-[10px] text-[#9B968D]">
                {myProfile?.tier?.label || "New Volunteer"} · {myProfile?.circle || volunteer?.circle || "Indore"}
              </div>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-[#9B968D] transition group-hover:translate-x-0.5 group-hover:text-[#F5BC82]" />
        </div>
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#090B0F]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#E89143] to-[#F5BC82] transition-all duration-500"
            style={{ width: `${Math.max(8, myProfile?.tier?.progressPct || 0)}%` }}
          />
        </div>
      </button>

      {/* Tabs + Quick Search */}
      <div className="mx-4 mt-3 space-y-2">
        <div className="grid grid-cols-2 rounded-xl bg-[#0A0C10]/80 p-1">
          <button
            type="button"
            onClick={() => setTab("priority")}
            className={`rounded-lg py-1.5 text-xs font-medium transition ${
              tab === "priority" ? "bg-[#212632] text-[#F4F1EA] shadow-sm" : "text-[#847F76] hover:text-[#D8D3C8]"
            }`}
          >
            Priority ({sortedPins.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("activity")}
            className={`rounded-lg py-1.5 text-xs font-medium transition ${
              tab === "activity" ? "bg-[#212632] text-[#F4F1EA] shadow-sm" : "text-[#847F76] hover:text-[#D8D3C8]"
            }`}
          >
            Live Activity
          </button>
        </div>

        {tab === "priority" && (
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#6B675F]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search area, children, medical…"
              className="h-8.5 w-full rounded-xl border border-white/[0.07] bg-[#0A0C10]/70 pl-8.5 pr-3 text-xs text-[#F4F1EA] placeholder:text-[#6B675F] transition focus:border-[#E89143]/60 focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Scrollable List */}
      <div className="mt-2 flex-1 space-y-1.5 overflow-y-auto px-3 pb-4 pt-1">
        {tab === "priority" ? (
          sortedPins.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#7D7870]">No spots match “{searchQuery}”.</div>
          ) : (
            sortedPins.map((pin) => {
              const selected = pin.pinId === selectedPinId;
              const confPct = Math.round((pin.confidence || 0.4) * 100);
              const status = pin.effectiveStatus;
              const dotColor =
                status === "served"
                  ? "bg-[#3FB979]"
                  : status === "claimed"
                  ? "bg-[#4D8DF6]"
                  : status === "partial"
                  ? "bg-[#36A89E]"
                  : pin.isFaded
                  ? "bg-[#6B675F]"
                  : pin.urgency === "high"
                  ? "bg-[#E05A47]"
                  : "bg-[#E89143]";

              return (
                <div
                  key={pin.pinId}
                  onClick={() => onSelectPin(pin)}
                  className={`group cursor-pointer rounded-2xl border p-3 transition active:scale-[0.99] ${
                    selected
                      ? "border-[#E89143]/55 bg-[#1B202B]"
                      : "border-white/[0.04] bg-[#131720]/55 hover:border-white/[0.1] hover:bg-[#171C26]"
                  } ${pin.isFaded ? "opacity-55 hover:opacity-100" : ""}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dotColor}`} />
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-semibold text-[#F4F1EA] group-hover:text-white">
                          {pin.areaName}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#847F76]">
                          <span className="font-mono-num text-[#D2CCC0]">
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
                    </div>

                    {status === "claimed" ? (
                      <span className="font-mono-num inline-flex shrink-0 items-center gap-1 rounded-md bg-[#4D8DF6]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#84B3FA]">
                        <Clock className="h-2.5 w-2.5" /> {pin.claimMinutesLeft}m
                      </span>
                    ) : status === "served" ? (
                      <span className="rounded-md bg-[#3FB979]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#5CD493]">
                        Served
                      </span>
                    ) : (
                      <span className="font-mono-num shrink-0 text-[11px] font-medium text-[#9B968D]">
                        {confPct}%
                      </span>
                    )}
                  </div>

                  {/* Tactile Icon Chips */}
                  <div className="mt-2 flex flex-wrap items-center gap-1 pl-4">
                    {status === "partial" && (
                      <span className="rounded-md bg-[#36A89E]/18 px-1.5 py-0.5 text-[10px] font-medium text-[#70D6CC]">
                        ½ Helped
                      </span>
                    )}
                    {(pin.groups || []).map((g) => (
                      <span
                        key={g}
                        className="rounded-md bg-[#E89143]/12 px-1.5 py-0.5 text-[10px] font-medium capitalize text-[#F5BC82]"
                      >
                        {g}
                      </span>
                    ))}
                    {(pin.needs || []).map((n) => {
                      const NeedIcon = NEED_ICON[n];
                      return (
                        <span
                          key={n}
                          className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] capitalize ${
                            n === "medical"
                              ? "bg-[#E05A47]/15 font-medium text-[#F6B4AA]"
                              : "bg-white/[0.05] text-[#A8A399]"
                          }`}
                        >
                          {NeedIcon && <NeedIcon className="h-2.5 w-2.5" />}
                          {n}
                        </span>
                      );
                    })}
                  </div>

                  {/* Confidence Bar + Micro Actions */}
                  <div
                    className="mt-2.5 flex items-center justify-between pl-4"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="h-1 w-20 overflow-hidden rounded-full bg-white/[0.07]">
                      <div
                        className="h-full rounded-full bg-[#E89143]/85 transition-all duration-300"
                        style={{ width: `${confPct}%` }}
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSpeakPin(pin)}
                        title="Listen in Hindi"
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition ${
                          speakingPinId === pin.pinId
                            ? "bg-[#E89143] text-[#090B0F]"
                            : "text-[#847F76] hover:bg-white/[0.08] hover:text-[#F4F1EA]"
                        }`}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                      {(status === "open" || status === "partial") && (
                        <button
                          type="button"
                          onClick={() => onQuickConfirm(pin.pinId)}
                          className="inline-flex h-7 items-center gap-1 rounded-lg border border-white/[0.09] bg-white/[0.02] px-2 text-[11px] font-medium text-[#D2CCC0] transition hover:border-[#E89143]/50 hover:bg-[#E89143]/10 hover:text-[#F4F1EA]"
                        >
                          <ThumbsUp className="h-3 w-3" /> Confirm
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )
        ) : (
          <div className="space-y-1">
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

              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onSelectPin(ev.pin)}
                  className="flex w-full items-start gap-2.5 rounded-xl p-2.5 text-left transition hover:bg-white/[0.05]"
                >
                  <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E89143]/80" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium leading-snug text-[#E5E0D5]">{ev.title}</div>
                    <div className="mt-0.5 truncate text-[11px] text-[#7D7870]">{ev.detail}</div>
                  </div>
                  <span className="font-mono-num shrink-0 text-[10px] text-[#6B675F]">
                    {shortTimeAgo(ev.at)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
