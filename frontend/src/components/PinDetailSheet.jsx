import React, { useState } from "react";
import {
  X,
  CheckCircle2,
  ThumbsUp,
  Clock,
  PackageCheck,
  Trash2,
  Volume2,
  Lock,
  Unlock,
  Navigation,
  Home,
  PhoneCall,
} from "lucide-react";
import { findNearestShelter } from "../data/indoreShelters.js";

function timeAgoLabel(iso) {
  if (!iso) return "";
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export default function PinDetailSheet({
  pin,
  volunteer,
  busy,
  privacyShield,
  isSpeaking,
  onSpeak,
  onClose,
  onConfirm,
  onClaim,
  onUnclaim,
  onPartial,
  onServed,
  onCleared,
}) {
  const [etaMinutes, setEtaMinutes] = useState(60);
  const [showPartialForm, setShowPartialForm] = useState(false);
  const [partialBlankets, setPartialBlankets] = useState(2);
  const [partialFood, setPartialFood] = useState(0);
  const [partialNote, setPartialNote] = useState("");

  if (!pin) return null;

  const status = pin.effectiveStatus;
  const confPct = Math.round((pin.confidence || 0.4) * 100);
  const isClaimedByMe = status === "claimed" && pin.activeClaim?.volunteerId === volunteer?.volunteerId;
  const isLandmarkUnlocked = !privacyShield || status === "claimed" || status === "served";
  const nearestShelter = findNearestShelter(pin.lat, pin.lng);
  const hasMedicalAlert = pin.needs?.includes("medical");
  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${pin.lat},${pin.lng}&travelmode=driving`;

  const countText =
    pin.countMin == null && pin.countMax == null
      ? "Unspecified"
      : pin.countMin === pin.countMax
      ? `${pin.countMin} people`
      : `${pin.countMin}–${pin.countMax} people`;

  const statusDot = {
    open: "bg-[#E05A47]",
    partial: "bg-[#36A89E]",
    claimed: "bg-[#4D8DF6]",
    served: "bg-[#3FB979]",
    cleared: "bg-[#6B675F]",
  }[status];

  const handlePartialSubmit = async (e) => {
    e.preventDefault();
    await onPartial(pin.pinId, {
      blankets: partialBlankets,
      food: partialFood,
      warmClothes: 0,
      note: partialNote,
    });
    setShowPartialForm(false);
    setPartialNote("");
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-[1100] flex max-h-[84vh] flex-col rounded-t-3xl border-t border-white/[0.1] bg-[#13161C]/98 shadow-2xl shadow-black/80 backdrop-blur-xl sm:inset-x-auto sm:right-4 sm:bottom-4 sm:top-[72px] sm:max-h-none sm:w-[400px] sm:rounded-3xl sm:border">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#9B968D]">
            <span className="inline-flex items-center gap-1.5 font-medium capitalize text-[#E5E0D5]">
              <span className={`h-2 w-2 rounded-full ${statusDot}`} />
              {status === "partial" ? "Partially helped" : status}
            </span>
            {pin.freshnessTier === "tonight" && status !== "served" && (
              <>
                <span className="opacity-40">·</span>
                <span className="text-[#E89143]">Verified tonight</span>
              </>
            )}
            {pin.isFaded && (
              <>
                <span className="opacity-40">·</span>
                <span>Faded report</span>
              </>
            )}
          </div>

          <h2 className="font-serif-brand mt-1.5 text-[22px] font-medium leading-snug text-[#F4F1EA]">
            {pin.areaName}
          </h2>

          {isLandmarkUnlocked ? (
            pin.landmarkHint && (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-[#9B968D]">
                <Unlock className="h-3.5 w-3.5 shrink-0 text-[#3FB979]" />
                <span>{pin.landmarkHint}</span>
              </p>
            )
          ) : (
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-[#B8B2A7]">
              <Lock className="h-3 w-3 shrink-0 text-[#E89143]" />
              <span>Exact landmark & navigation unlock on Claim</span>
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onSpeak(pin)}
            title="Listen in Hindi"
            className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition ${
              isSpeaking
                ? "border-[#E89143] bg-[#E89143] text-[#0C0E12]"
                : "border-white/[0.1] bg-white/[0.03] text-[#E5E0D5] hover:bg-white/[0.08]"
            }`}
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>{isSpeaking ? "Stop" : "Suno"}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] text-[#9B968D] hover:bg-white/[0.06] hover:text-[#F4F1EA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {/* Clean 3-Column Metrics */}
        <div className="grid grid-cols-3 divide-x divide-white/[0.07] rounded-2xl border border-white/[0.07] bg-[#181C24] py-3 text-center">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#847F76]">Estimate</div>
            <div className="font-mono-num mt-1 text-sm font-semibold text-[#F4F1EA]">{countText}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#847F76]">Confidence</div>
            <div className="font-mono-num mt-1 text-sm font-semibold text-[#F4F1EA]">{confPct}%</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#847F76]">Priority</div>
            <div className="font-mono-num mt-1 text-sm font-semibold text-[#E89143]">
              {pin.priorityScore}
              <span className="text-[10px] text-[#6B675F]">/100</span>
            </div>
          </div>
        </div>

        {/* Minimal Needs & Vulnerable Group Chips */}
        <div className="flex flex-wrap gap-1.5">
          {(pin.needs || []).map((need) => (
            <span
              key={need}
              className="rounded-lg border border-white/[0.08] bg-[#1A1F28] px-2.5 py-1 text-xs font-medium capitalize text-[#F4F1EA]"
            >
              {need}
            </span>
          ))}
          {(pin.groups || []).map((grp) => (
            <span
              key={grp}
              className="rounded-lg border border-[#E89143]/25 bg-[#E89143]/10 px-2.5 py-1 text-xs font-medium capitalize text-[#F4B678]"
            >
              {grp}
            </span>
          ))}
        </div>

        {/* Medical Escalation */}
        {hasMedicalAlert && status !== "served" && (
          <div className="space-y-2.5 rounded-2xl border border-[#E05A47]/35 bg-[#E05A47]/10 p-3.5 text-xs">
            <div className="font-semibold text-[#F6B4AA]">Medical help flagged — escalate if urgent</div>
            <div className="flex gap-2">
              <a
                href="tel:108"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#E05A47] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
              >
                <PhoneCall className="h-3.5 w-3.5" /> Call 108
              </a>
              <a
                href="tel:07312535555"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#13161C] px-3 py-1.5 text-xs font-medium text-[#F4F1EA]"
              >
                IMC Helpline
              </a>
            </div>
          </div>
        )}

        {/* Active Claim Status */}
        {status === "claimed" && pin.activeClaim && (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#4D8DF6]/30 bg-[#4D8DF6]/10 px-3.5 py-3 text-xs">
            <div className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-[#7AAAF8]" />
              <div>
                <div className="font-semibold text-[#F4F1EA]">
                  Claimed by {pin.activeClaim.name} {isClaimedByMe ? "(You)" : ""}
                </div>
                <div className="text-[11px] text-[#9B968D]">
                  Auto-releases in <span className="font-mono-num text-[#F4F1EA]">{pin.claimMinutesLeft}m</span>
                </div>
              </div>
            </div>
            {isClaimedByMe && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onUnclaim(pin.pinId)}
                className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] font-medium text-[#E5E0D5] hover:bg-white/[0.06]"
              >
                Release
              </button>
            )}
          </div>
        )}

        {/* Served Status */}
        {status === "served" && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-[#3FB979]/30 bg-[#3FB979]/10 px-3.5 py-3 text-xs">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#3FB979]" />
            <div>
              <div className="font-semibold text-[#F4F1EA]">Served by {pin.servedBy?.name || "Volunteer"}</div>
              <div className="text-[11px] text-[#9B968D]">{timeAgoLabel(pin.servedAt)}</div>
            </div>
          </div>
        )}

        {/* Navigation + Nearest Rain Basera */}
        <div className="space-y-2">
          {isLandmarkUnlocked && (
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-[#181C24] text-xs font-medium text-[#F4F1EA] transition hover:border-white/20 hover:bg-[#1E232D]"
            >
              <Navigation className="h-3.5 w-3.5 text-[#E89143]" />
              <span>Directions in Google Maps</span>
            </a>
          )}

          {nearestShelter && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/[0.07] bg-[#181C24] px-3.5 py-2.5 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <Home className="h-4 w-4 shrink-0 text-[#9D86F7]" />
                <div className="min-w-0">
                  <div className="truncate font-medium text-[#E5E0D5]">{nearestShelter.name}</div>
                  <div className="text-[11px] text-[#847F76]">
                    <span className="font-mono-num text-[#C5C0B6]">{nearestShelter.distanceKm} km</span> · ~
                    {nearestShelter.capacity} beds
                  </div>
                </div>
              </div>
              <a
                href={`https://www.google.com/maps/dir/?api=1&origin=${pin.lat},${pin.lng}&destination=${nearestShelter.lat},${nearestShelter.lng}&travelmode=driving`}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 rounded-lg border border-white/[0.1] px-2.5 py-1 text-[11px] font-medium text-[#C5C0B6] hover:text-[#F4F1EA]"
              >
                Route
              </a>
            </div>
          )}
        </div>

        {/* Voice Transcript */}
        {pin.transcript && (
          <div className="rounded-2xl border border-white/[0.07] bg-[#0F1217] p-3.5">
            <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7D7870]">
              Voice Transcript
            </div>
            <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-[#D8D3C8]">
              “{pin.transcript}”
            </p>
            <div className="mt-2 text-[11px] text-[#6B675F]">
              {pin.reportedBy?.name || "Volunteer"} · {timeAgoLabel(pin.createdAt)} ·{" "}
              {pin.confirmations?.length || 0} confirmations
            </div>
          </div>
        )}

        {/* Deliveries Logged */}
        {pin.deliveries?.length > 0 && (
          <div className="rounded-2xl border border-white/[0.07] bg-[#181C24] p-3.5">
            <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#36A89E]">
              Deliveries Logged
            </div>
            <ul className="mt-2 space-y-2">
              {pin.deliveries.map((d, i) => (
                <li key={i} className="text-xs text-[#C5C0B6]">
                  <span className="font-semibold text-[#F4F1EA]">{d.name}</span> delivered{" "}
                  {[
                    d.blankets ? `${d.blankets} blankets` : null,
                    d.food ? `${d.food} meals` : null,
                    d.warmClothes ? `${d.warmClothes} warm clothes` : null,
                  ]
                    .filter(Boolean)
                    .join(", ") || "relief"}{" "}
                  <span className="text-[#6B675F]">· {timeAgoLabel(d.at)}</span>
                  {d.note && <div className="mt-0.5 text-[11px] text-[#847F76]">{d.note}</div>}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Partial Delivery Stepper */}
        {showPartialForm && status !== "served" && (
          <form
            onSubmit={handlePartialSubmit}
            className="space-y-3 rounded-2xl border border-white/[0.12] bg-[#181C24] p-3.5"
          >
            <div className="text-xs font-semibold text-[#F4F1EA]">Log partial delivery</div>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-[11px] text-[#9B968D]">
                Blankets given
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={partialBlankets}
                  onChange={(e) => setPartialBlankets(Number(e.target.value))}
                  className="font-mono-num mt-1 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3 py-2 text-sm text-[#F4F1EA]"
                />
              </label>
              <label className="block text-[11px] text-[#9B968D]">
                Food packets given
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={partialFood}
                  onChange={(e) => setPartialFood(Number(e.target.value))}
                  className="font-mono-num mt-1 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3 py-2 text-sm text-[#F4F1EA]"
                />
              </label>
            </div>
            <input
              type="text"
              placeholder="Optional note (e.g., 3 people still need blankets)"
              value={partialNote}
              onChange={(e) => setPartialNote(e.target.value)}
              className="w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3 py-2 text-xs text-[#F4F1EA] placeholder:text-[#5F5B53]"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={busy}
                className="flex-1 rounded-xl bg-[#F4F1EA] py-2.5 text-xs font-semibold text-[#0C0E12] hover:bg-[#E89143]"
              >
                Save Partial Delivery
              </button>
              <button
                type="button"
                onClick={() => setShowPartialForm(false)}
                className="rounded-xl border border-white/[0.1] px-3 py-2.5 text-xs text-[#9B968D]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Action Footer */}
      {status !== "served" && status !== "cleared" && (
        <div className="space-y-2.5 border-t border-white/[0.07] bg-[#0F1217] px-5 py-3.5">
          {status !== "claimed" && (
            <div className="flex items-center gap-2">
              <div className="flex rounded-xl border border-white/[0.08] bg-[#161A22] p-0.5">
                {[30, 60, 90].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setEtaMinutes(m)}
                    className={`font-mono-num rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      etaMinutes === m ? "bg-[#2A303D] text-[#F4F1EA]" : "text-[#847F76] hover:text-[#F4F1EA]"
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => onClaim(pin.pinId, etaMinutes)}
                className="h-10 flex-1 rounded-xl bg-[#E89143] text-xs font-semibold text-[#0C0E12] transition hover:bg-[#F4B678] disabled:opacity-50"
              >
                Claim Spot ({etaMinutes}m ETA)
              </button>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => onConfirm(pin.pinId)}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-white/[0.09] bg-[#181C24] text-xs font-medium text-[#E5E0D5] transition hover:bg-[#212631]"
            >
              <ThumbsUp className="h-3.5 w-3.5 text-[#9B968D]" /> Confirm
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => setShowPartialForm((v) => !v)}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-white/[0.09] bg-[#181C24] text-xs font-medium text-[#E5E0D5] transition hover:bg-[#212631]"
            >
              <PackageCheck className="h-3.5 w-3.5 text-[#9B968D]" /> Partial
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => onServed(pin.pinId)}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#F4F1EA] text-xs font-semibold text-[#0C0E12] transition hover:bg-[#3FB979]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Served
            </button>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => onCleared(pin.pinId)}
            className="flex w-full items-center justify-center gap-1.5 pt-0.5 text-[11px] text-[#6B675F] hover:text-[#9B968D]"
          >
            <Trash2 className="h-3 w-3" /> Spot empty / moved to shelter
          </button>
        </div>
      )}
    </div>
  );
}
