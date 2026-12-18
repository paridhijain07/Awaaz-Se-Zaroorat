import React, { useState } from "react";
import {
  X,
  CheckCircle2,
  ThumbsUp,
  Clock,
  Users,
  PackageCheck,
  MapPin,
  AlertTriangle,
  Quote,
  Sparkles,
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
      ? "Unspecified count"
      : pin.countMin === pin.countMax
      ? `${pin.countMin} people`
      : `${pin.countMin}–${pin.countMax} people`;

  const statusBadge = {
    open: "border-orange-500/40 bg-orange-500/15 text-orange-300",
    partial: "border-teal-500/40 bg-teal-500/15 text-teal-300",
    claimed: "border-blue-500/40 bg-blue-500/15 text-blue-300",
    served: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    cleared: "border-slate-600 bg-slate-800 text-slate-300",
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
    <div className="fixed inset-x-0 bottom-0 z-[1100] flex max-h-[82vh] flex-col rounded-t-3xl border-t border-slate-700/80 bg-[#0F172A]/98 shadow-2xl shadow-black/80 backdrop-blur-xl sm:inset-x-auto sm:right-4 sm:bottom-4 sm:top-20 sm:max-h-none sm:w-[420px] sm:rounded-3xl sm:border">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${statusBadge}`}>
              {status === "partial" ? "Partially Helped" : status}
            </span>
            {pin.freshnessTier === "tonight" && status !== "served" && (
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                Active Tonight
              </span>
            )}
            {pin.isFaded && (
              <span className="rounded-full border border-slate-600 bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-400">
                Faded · Needs Re-check
              </span>
            )}
            {pin.claimExpired && (
              <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
                Previous Claim Expired
              </span>
            )}
          </div>
          <h2 className="mt-2 truncate text-lg font-extrabold text-white">{pin.areaName}</h2>
          {isLandmarkUnlocked ? (
            pin.landmarkHint && (
              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-300">
                <Unlock className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>{pin.landmarkHint}</span>
              </p>
            )
          ) : (
            <p className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-violet-500/35 bg-violet-500/10 px-2 py-1 text-[11px] font-semibold text-violet-200">
              <Lock className="h-3 w-3 shrink-0 text-violet-300" />
              <span>Fog of Warmth: Claim spot to unlock exact landmark & navigation</span>
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onSpeak(pin)}
            title="Listen to spot summary in Hindi"
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition ${
              isSpeaking
                ? "border-amber-400 bg-amber-400 text-slate-950"
                : "border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
            }`}
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>{isSpeaking ? "Stop" : "Suno"}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {/* Metrics Row */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3">
            <div className="flex items-center gap-1 text-[11px] text-slate-400">
              <Users className="h-3.5 w-3.5 text-amber-400" /> Estimate
            </div>
            <div className="font-mono-num mt-1 text-sm font-bold text-white">{countText}</div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3">
            <div className="flex items-center gap-1 text-[11px] text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-sky-400" /> Confidence
            </div>
            <div className="font-mono-num mt-1 text-sm font-bold text-white">{confPct}%</div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full ${
                  confPct >= 65 ? "bg-emerald-400" : confPct >= 35 ? "bg-amber-400" : "bg-slate-500"
                }`}
                style={{ width: `${confPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3">
            <div className="flex items-center gap-1 text-[11px] text-slate-400">
              <AlertTriangle className="h-3.5 w-3.5 text-orange-400" /> Priority
            </div>
            <div className="font-mono-num mt-1 text-sm font-bold text-white">
              {pin.priorityScore}
              <span className="text-[11px] font-normal text-slate-400">/100</span>
            </div>
          </div>
        </div>

        {/* Needs & Vulnerable Groups */}
        <div className="flex flex-wrap gap-1.5">
          {(pin.needs || []).map((need) => (
            <span
              key={need}
              className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold capitalize text-amber-200"
            >
              Needs: {need}
            </span>
          ))}
          {(pin.groups || []).map((grp) => (
            <span
              key={grp}
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold capitalize text-rose-200"
            >
              {grp}
            </span>
          ))}
        </div>

        {/* Medical Escalation Banner */}
        {hasMedicalAlert && status !== "served" && (
          <div className="space-y-2 rounded-2xl border border-rose-500/50 bg-rose-500/15 p-3.5 text-xs">
            <div className="flex items-center gap-2 font-extrabold text-rose-200">
              <PhoneCall className="h-4 w-4 text-rose-400" />
              <span>Medical Urgency Flagged — Escalate If Critical</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href="tel:108"
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-rose-400"
              >
                <PhoneCall className="h-3.5 w-3.5" /> Call 108 Ambulance
              </a>
              <a
                href="tel:07312535555"
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-slate-900 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/20"
              >
                IMC Winter Helpline
              </a>
            </div>
          </div>
        )}

        {/* 1-Tap Navigation (Unlocked when Claimed or Privacy Shield off) + Nearest Rain Basera */}
        <div className="grid grid-cols-1 gap-2">
          {isLandmarkUnlocked && (
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 text-xs font-extrabold text-sky-200 transition hover:bg-sky-500/25"
            >
              <Navigation className="h-3.5 w-3.5 text-sky-400" />
              <span>Navigate to Exact Spot in Google Maps</span>
            </a>
          )}

          {nearestShelter && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-violet-500/30 bg-violet-500/10 px-3.5 py-2.5 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Home className="h-4 w-4 shrink-0 text-violet-400" />
                <div className="min-w-0">
                  <div className="truncate font-bold text-violet-100">
                    Nearest Rain Basera: {nearestShelter.name}
                  </div>
                  <div className="text-[11px] text-violet-200/80">
                    <span className="font-mono-num font-bold">{nearestShelter.distanceKm} km</span> away · ~
                    {nearestShelter.capacity} beds · {nearestShelter.helpline}
                  </div>
                </div>
              </div>
              <a
                href={`https://www.google.com/maps/dir/?api=1&origin=${pin.lat},${pin.lng}&destination=${nearestShelter.lat},${nearestShelter.lng}&travelmode=driving`}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 rounded-lg border border-violet-400/40 bg-slate-900/90 px-2.5 py-1 text-[11px] font-bold text-violet-200 hover:bg-violet-500/20"
              >
                Route
              </a>
            </div>
          )}
        </div>

        {/* Active Claim Banner */}
        {status === "claimed" && pin.activeClaim && (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-blue-500/40 bg-blue-500/15 px-3.5 py-3 text-xs text-blue-200">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-400 shrink-0" />
              <div>
                <div className="font-bold text-white">
                  Claimed by {pin.activeClaim.name} {isClaimedByMe ? "(You)" : ""}
                </div>
                <div className="text-[11px] text-blue-200/80">
                  Auto-expires in <span className="font-mono-num font-bold">{pin.claimMinutesLeft} min</span> to
                  prevent ghost claims
                </div>
              </div>
            </div>
            {isClaimedByMe && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onUnclaim(pin.pinId)}
                className="rounded-lg border border-blue-400/40 px-2.5 py-1 text-[11px] font-bold text-blue-200 hover:bg-blue-500/20"
              >
                Release
              </button>
            )}
          </div>
        )}

        {/* Served Banner */}
        {status === "served" && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-3 text-xs text-emerald-200">
            <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
            <div>
              <div className="font-bold text-white">Marked Served by {pin.servedBy?.name || "Volunteer"}</div>
              <div className="text-[11px] text-emerald-200/80">Completed {timeAgoLabel(pin.servedAt)}</div>
            </div>
          </div>
        )}

        {/* Original Transcript */}
        {pin.transcript && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              <Quote className="h-3.5 w-3.5 text-amber-400" /> Voice Transcript (Editable via Confirm)
            </div>
            <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-200">
              “{pin.transcript}”
            </p>
            <div className="mt-2 text-[11px] text-slate-500">
              Reported by {pin.reportedBy?.name || "Volunteer"} · {timeAgoLabel(pin.createdAt)} ·{" "}
              {pin.confirmations?.length || 0} confirmations
            </div>
          </div>
        )}

        {/* Partial Deliveries History */}
        {pin.deliveries?.length > 0 && (
          <div className="rounded-2xl border border-teal-500/25 bg-teal-500/5 p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wide text-teal-300">
              Deliveries Logged Tonight
            </div>
            <ul className="mt-2 space-y-2">
              {pin.deliveries.map((d, i) => (
                <li key={i} className="text-xs text-slate-300">
                  <span className="font-semibold text-white">{d.name}</span> delivered{" "}
                  {[
                    d.blankets ? `${d.blankets} blankets` : null,
                    d.food ? `${d.food} food` : null,
                    d.warmClothes ? `${d.warmClothes} warm clothes` : null,
                  ]
                    .filter(Boolean)
                    .join(", ") || "relief"}{" "}
                  <span className="text-slate-500">· {timeAgoLabel(d.at)}</span>
                  {d.note && <div className="text-[11px] text-slate-400">{d.note}</div>}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Partial Delivery Stepper Form */}
        {showPartialForm && status !== "served" && (
          <form
            onSubmit={handlePartialSubmit}
            className="space-y-3 rounded-2xl border border-teal-500/40 bg-slate-900 p-3.5"
          >
            <div className="text-xs font-bold text-teal-300">Log Partial Delivery (keeps remaining spot open)</div>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-xs text-slate-300">
                Blankets given
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={partialBlankets}
                  onChange={(e) => setPartialBlankets(Number(e.target.value))}
                  className="font-mono-num mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="block text-xs text-slate-300">
                Food packets given
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={partialFood}
                  onChange={(e) => setPartialFood(Number(e.target.value))}
                  className="font-mono-num mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </label>
            </div>
            <input
              type="text"
              placeholder="Optional note (e.g., 3 people still need blankets)"
              value={partialNote}
              onChange={(e) => setPartialNote(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={busy}
                className="flex-1 rounded-xl bg-teal-500 py-2.5 text-xs font-bold text-slate-950 hover:bg-teal-400"
              >
                Save Partial Delivery
              </button>
              <button
                type="button"
                onClick={() => setShowPartialForm(false)}
                className="rounded-xl border border-slate-700 px-3 py-2.5 text-xs font-semibold text-slate-300"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Action Footer */}
      {status !== "served" && status !== "cleared" && (
        <div className="space-y-2.5 border-t border-slate-800 bg-slate-950/60 px-5 py-3.5">
          {/* Time-Boxed Claim ETA Selector */}
          {status !== "claimed" && (
            <div className="flex items-center gap-2">
              <div className="flex rounded-xl border border-slate-700 bg-slate-900 p-1">
                {[30, 60, 90].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setEtaMinutes(m)}
                    className={`font-mono-num rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                      etaMinutes === m ? "bg-blue-500 text-white" : "text-slate-400 hover:text-white"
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
                className="flex-1 rounded-xl bg-blue-500 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-400 disabled:opacity-50"
              >
                Claim Spot ({etaMinutes}m ETA)
              </button>
            </div>
          )}

          {/* Secondary Action Row */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => onConfirm(pin.pinId)}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs font-bold text-amber-300 transition hover:bg-amber-500/20 disabled:opacity-50"
            >
              <ThumbsUp className="h-3.5 w-3.5" /> Confirm
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => setShowPartialForm((v) => !v)}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-teal-500/40 bg-teal-500/10 text-xs font-bold text-teal-300 transition hover:bg-teal-500/20 disabled:opacity-50"
            >
              <PackageCheck className="h-3.5 w-3.5" /> Partial
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => onServed(pin.pinId)}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Served
            </button>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => onCleared(pin.pinId)}
            className="flex w-full items-center justify-center gap-1.5 py-1 text-[11px] font-medium text-slate-500 hover:text-slate-300"
          >
            <Trash2 className="h-3 w-3" /> Spot Empty / People Moved to Shelter
          </button>
        </div>
      )}
    </div>
  );
}
