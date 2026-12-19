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
    <aside className="fixed left-0 top-14 bottom-0 z-[950] flex w-[88vw] max-w-[350px] flex-col border-r border-white/[0.07] bg-[#0F1217]/95 shadow-2xl shadow-black/60 backdrop-blur-xl">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E89143]" />
            <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9B968D]">
              Tonight’s Dispatch
            </h2>
          </div>
          <p className="font-serif-brand mt-1 text-xl font-medium text-[#F4F1EA]">
            ~{telemetry.peopleMin}–{telemetry.peopleMax} people uncovered
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Collapse panel"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] text-[#9B968D] transition hover:bg-white/[0.05] hover:text-[#F4F1EA]"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      {/* Quiet Editorial Metric Strip */}
      <div className="mx-4 grid grid-cols-3 divide-x divide-white/[0.07] rounded-2xl border border-white/[0.07] bg-[#151921] py-2.5 text-center">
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
        className="group mx-4 mt-2.5 rounded-2xl border border-[#E89143]/35 bg-gradient-to-r from-[#E89143]/14 via-[#181C24] to-[#151921] p-3 text-left transition hover:border-[#E89143]/70"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#E89143]/20 text-[#E89143]">
              <Award className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-[#F4F1EA]">
                {myProfile?.name || volunteer?.name} ·{" "}
                <span className="font-mono-num text-[#F4B678]">{myProfile?.sevaScore ?? 0} Seva pts</span>
              </div>
              <div className="truncate text-[10px] text-[#9B968D]">
                {myProfile?.tier?.label || "New Volunteer"} · {myProfile?.circle || volunteer?.circle || "Indore"}
              </div>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-[#9B968D] transition group-hover:translate-x-0.5 group-hover:text-[#F4B678]" />
        </div>
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#0C0E12]">
          <div
            className="h-full rounded-full bg-[#E89143] transition-all"
            style={{ width: `${Math.max(8, myProfile?.tier?.progressPct || 0)}%` }}
          />
        </div>
      </button>

      {/* Clean Segmented Tabs */}
      <div className="mx-4 mt-3 grid grid-cols-2 rounded-xl bg-[#151921] p-1">
        <button
          type="button"
          onClick={() => setTab("priority")}
          className={`rounded-lg py-1.5 text-xs font-medium transition ${
            tab === "priority"
              ? "bg-[#232833] text-[#F4F1EA] shadow-sm"
              : "text-[#847F76] hover:text-[#D8D3C8]"
          }`}
        >
          Priority ({sortedPins.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("activity")}
          className={`rounded-lg py-1.5 text-xs font-medium transition ${
            tab === "activity"
              ? "bg-[#232833] text-[#F4F1EA] shadow-sm"
              : "text-[#847F76] hover:text-[#D8D3C8]"
          }`}
        >
          Activity
        </button>
      </div>

      {/* Scrollable List */}
      <div className="mt-2 flex-1 space-y-1.5 overflow-y-auto px-3 pb-24 pt-1">
        {tab === "priority" ? (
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
                className={`group cursor-pointer rounded-2xl border p-3 transition ${
                  selected
                    ? "border-[#E89143]/50 bg-[#1A1F28]"
                    : "border-transparent bg-transparent hover:border-white/[0.07] hover:bg-[#151921]"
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
                        <span className="font-mono-num text-[#C5C0B6]">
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
                    <span className="font-mono-num inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[#7AAAF8]">
                      <Clock className="h-3 w-3" /> {pin.claimMinutesLeft}m
                    </span>
                  ) : status === "served" ? (
                    <span className="text-[11px] font-medium text-[#3FB979]">Served</span>
                  ) : (
                    <span className="font-mono-num shrink-0 text-[11px] font-medium text-[#9B968D]">
                      {confPct}%
                    </span>
                  )}
                </div>

                {/* Minimal Tags */}
                <div className="mt-2 flex flex-wrap items-center gap-1 pl-4">
                  {status === "partial" && (
                    <span className="rounded-md bg-[#36A89E]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#6ED2C8]">
                      Partially helped
                    </span>
                  )}
                  {(pin.groups || []).map((g) => (
                    <span
                      key={g}
                      className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-medium capitalize text-[#E5C2A3]"
                    >
                      {g}
                    </span>
                  ))}
                  {(pin.needs || []).map((n) => (
                    <span
                      key={n}
                      className="rounded-md bg-white/[0.04] px-1.5 py-0.5 text-[10px] capitalize text-[#9B968D]"
                    >
                      {n}
                    </span>
                  ))}
                </div>

                {/* Subtle Inline Actions on Hover / Selection */}
                <div
                  className="mt-2.5 flex items-center justify-between pl-4"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="h-0.5 w-20 overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      className="h-full rounded-full bg-[#E89143]/80"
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
                          ? "bg-[#E89143] text-[#0C0E12]"
                          : "text-[#847F76] hover:bg-white/[0.07] hover:text-[#F4F1EA]"
                      }`}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                    {(status === "open" || status === "partial") && (
                      <button
                        type="button"
                        onClick={() => onQuickConfirm(pin.pinId)}
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-white/[0.08] px-2 text-[11px] font-medium text-[#C5C0B6] transition hover:border-white/20 hover:bg-white/[0.05] hover:text-[#F4F1EA]"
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
                  className="flex w-full items-start gap-2.5 rounded-xl p-2.5 text-left transition hover:bg-[#151921]"
                >
                  <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9B968D]" />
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
