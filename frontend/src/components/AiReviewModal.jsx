import React, { useEffect, useState } from "react";
import {
  X,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  GitMerge,
  RefreshCw,
  MapPin,
  ShieldCheck,
  Code2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

const GROUP_OPTIONS = ["children", "elderly", "women", "disabled"];
const NEED_OPTIONS = ["blankets", "food", "warm clothes", "medical"];
const URGENCY_OPTIONS = ["low", "medium", "high"];

const ACTION_META = {
  new_pin: {
    badge: "New Relief Spot",
    cls: "border-amber-500/40 bg-amber-500/15 text-amber-300",
    cta: "Save New Pin to Map",
  },
  confirm_update: {
    badge: "Context AI: Confirm Existing Pin",
    cls: "border-sky-500/40 bg-sky-500/15 text-sky-300",
    cta: "Confirm & Update Matched Pin",
  },
  partial_delivery: {
    badge: "Context AI: Partial Delivery",
    cls: "border-teal-500/40 bg-teal-500/15 text-teal-300",
    cta: "Log Partial Delivery on Matched Pin",
  },
  spot_empty: {
    badge: "Context AI: Spot Empty / Moved",
    cls: "border-rose-500/40 bg-rose-500/15 text-rose-300",
    cta: "Mark Matched Spot Empty",
  },
};

export default function AiReviewModal({
  job,
  onClose,
  onReanalyze,
  onSaveNewPin,
  onMergeConfirm,
  onApplyPartial,
  onApplyCleared,
}) {
  const [transcript, setTranscript] = useState("");
  const [action, setAction] = useState("new_pin");
  const [matchedPinId, setMatchedPinId] = useState(null);
  const [areaName, setAreaName] = useState("");
  const [landmarkHint, setLandmarkHint] = useState("");
  const [countMin, setCountMin] = useState("");
  const [countMax, setCountMax] = useState("");
  const [groups, setGroups] = useState([]);
  const [needs, setNeeds] = useState([]);
  const [urgency, setUrgency] = useState("medium");
  const [deliveredBlankets, setDeliveredBlankets] = useState(0);
  const [deliveredFood, setDeliveredFood] = useState(0);
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [reanalyzing, setReanalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showTrace, setShowTrace] = useState(false);

  useEffect(() => {
    if (!job) return;
    const ai = job.aiResult || {};
    setTranscript(job.transcript || "");
    setAction(ai.action || "new_pin");
    setMatchedPinId(ai.matchedPinId || null);
    setLandmarkHint(ai.landmarkHint || "");
    setAreaName(ai.landmarkHint ? ai.landmarkHint.slice(0, 48) : "Indore Night Spot");
    setCountMin(ai.countMin ?? "");
    setCountMax(ai.countMax ?? "");
    setGroups(ai.groups || []);
    setNeeds(ai.needs || []);
    setUrgency(ai.urgency || "medium");
    setDeliveredBlankets(ai.delivered?.blankets || 0);
    setDeliveredFood(ai.delivered?.food || 0);
    setDuplicateWarning(null);
    setError("");
  }, [job]);

  if (!job) return null;

  const matchedPin = (job.nearbyPins || []).find((p) => p.pinId === matchedPinId);
  const meta = ACTION_META[action] || ACTION_META.new_pin;

  const toggleItem = (list, setList, value) => {
    setList(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const handleReanalyze = async () => {
    if (!transcript.trim()) return;
    setReanalyzing(true);
    setError("");
    try {
      const updated = await onReanalyze({ transcript, lat: job.lat, lng: job.lng });
      const ai = updated.aiResult || {};
      setAction(ai.action || "new_pin");
      setMatchedPinId(ai.matchedPinId || null);
      setCountMin(ai.countMin ?? "");
      setCountMax(ai.countMax ?? "");
      setGroups(ai.groups || []);
      setNeeds(ai.needs || []);
      setUrgency(ai.urgency || "medium");
      setLandmarkHint(ai.landmarkHint || landmarkHint);
      setDeliveredBlankets(ai.delivered?.blankets || 0);
      setDeliveredFood(ai.delivered?.food || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setReanalyzing(false);
    }
  };

  const parseNumOrNull = (val) => {
    if (val === "" || val === null || val === undefined) return null;
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
  };

  const handlePrimarySubmit = async (forceNew = false) => {
    setSaving(true);
    setError("");
    try {
      const cMin = parseNumOrNull(countMin);
      const cMax = parseNumOrNull(countMax);

      if (!forceNew && action === "confirm_update" && matchedPinId) {
        await onMergeConfirm(matchedPinId, {
          countMin: cMin,
          countMax: cMax,
          needs,
          transcript,
        });
        return;
      }

      if (!forceNew && action === "partial_delivery" && matchedPinId) {
        await onApplyPartial(matchedPinId, {
          blankets: Number(deliveredBlankets) || 0,
          food: Number(deliveredFood) || 0,
          warmClothes: 0,
          remainingMin: cMin,
          remainingMax: cMax,
          note: transcript,
        });
        return;
      }

      if (!forceNew && action === "spot_empty" && matchedPinId) {
        await onApplyCleared(matchedPinId);
        return;
      }

      await onSaveNewPin({
        lat: job.lat,
        lng: job.lng,
        areaName: areaName.trim() || landmarkHint.trim() || "Indore Night Spot",
        landmarkHint: landmarkHint.trim(),
        countMin: cMin,
        countMax: cMax,
        groups,
        needs: needs.length > 0 ? needs : ["blankets"],
        urgency,
        transcript,
        forceNew,
      });
    } catch (err) {
      if (err.status === 409 && err.data?.code === "DUPLICATE_NEARBY") {
        setDuplicateWarning(err.data.duplicate);
      } else {
        setError(err.message || "Could not save report");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[1250] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-slate-700/80 bg-[#0F172A] shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.cls}`}>
                <Sparkles className="h-3 w-3" /> {meta.badge}
              </span>
              {job.aiResult?.fallback && (
                <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                  Manual Fallback Mode
                </span>
              )}
            </div>
            <h2 className="mt-1.5 text-base font-extrabold text-white">Review Extracted Voice Report</h2>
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
          {/* Matched Nearby Pin Context Banner */}
          {matchedPin && action !== "new_pin" && (
            <div className="rounded-2xl border border-sky-500/35 bg-sky-500/10 p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold text-sky-200">
                  Matched Nearby Pin: {matchedPin.areaName} ({matchedPin.distanceMeters}m away)
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAction("new_pin");
                    setMatchedPinId(null);
                  }}
                  className="rounded-lg border border-slate-600 bg-slate-900 px-2 py-1 text-[11px] font-semibold text-slate-300 hover:text-white"
                >
                  Save as New Pin Instead
                </button>
              </div>
              {job.aiResult?.matchReason && (
                <p className="mt-1 text-[11px] text-sky-200/80">{job.aiResult.matchReason}</p>
              )}
            </div>
          )}

          {/* 100m Duplicate Guard Banner */}
          {duplicateWarning && (
            <div className="space-y-2.5 rounded-2xl border border-amber-500/50 bg-amber-500/15 p-3.5 text-xs">
              <div className="flex items-start gap-2 text-amber-200">
                <GitMerge className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div>
                  <div className="font-bold text-white">
                    Same spot as “{duplicateWarning.areaName}” ({duplicateWarning.distanceMeters}m away)?
                  </div>
                  <p className="mt-0.5 text-[11px] text-amber-100/80">
                    Merging avoids duplicate reports and boosts confidence on the existing pin.
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    onMergeConfirm(duplicateWarning.pinId, {
                      countMin: parseNumOrNull(countMin),
                      countMax: parseNumOrNull(countMax),
                      needs,
                      transcript,
                    })
                  }
                  className="flex-1 rounded-xl bg-amber-400 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                >
                  Yes — Merge as Confirmation
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handlePrimarySubmit(true)}
                  className="rounded-xl border border-slate-600 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200"
                >
                  No, Separate Spot
                </button>
              </div>
            </div>
          )}

          {/* Editable Transcript */}
          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-300">Voice Transcript (Editable)</label>
              <button
                type="button"
                disabled={reanalyzing}
                onClick={handleReanalyze}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 hover:text-amber-200"
              >
                <RefreshCw className={`h-3 w-3 ${reanalyzing ? "animate-spin" : ""}`} />
                Re-extract with AI
              </button>
            </div>
            <textarea
              rows={2}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs leading-relaxed text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          {/* Partial Delivery Fields */}
          {action === "partial_delivery" && (
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-teal-500/30 bg-teal-500/5 p-3">
              <label className="block text-xs text-teal-200">
                Blankets delivered
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={deliveredBlankets}
                  onChange={(e) => setDeliveredBlankets(e.target.value)}
                  className="font-mono-num mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="block text-xs text-teal-200">
                Food packets delivered
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={deliveredFood}
                  onChange={(e) => setDeliveredFood(e.target.value)}
                  className="font-mono-num mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </label>
            </div>
          )}

          {/* Spot Details (for new_pin, confirm_update, partial_delivery) */}
          {action !== "spot_empty" && (
            <>
              {action === "new_pin" && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-xs text-slate-300">
                    Area Name (Indore)
                    <input
                      type="text"
                      value={areaName}
                      onChange={(e) => setAreaName(e.target.value)}
                      placeholder="e.g. Rajwada Flyover"
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    />
                  </label>
                  <label className="block text-xs text-slate-300">
                    Public Landmark Cue (No names)
                    <input
                      type="text"
                      value={landmarkHint}
                      onChange={(e) => setLandmarkHint(e.target.value)}
                      placeholder="e.g. Under pillar 12 near tea stall"
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    />
                  </label>
                </div>
              )}

              {/* Count Range */}
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs text-slate-300">
                  {action === "partial_delivery" ? "Remaining Min People" : "Min People (Range)"}
                  <input
                    type="number"
                    min={0}
                    max={100}
                    placeholder="Optional"
                    value={countMin}
                    onChange={(e) => setCountMin(e.target.value)}
                    className="font-mono-num mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </label>
                <label className="block text-xs text-slate-300">
                  {action === "partial_delivery" ? "Remaining Max People" : "Max People (Range)"}
                  <input
                    type="number"
                    min={0}
                    max={100}
                    placeholder="Optional"
                    value={countMax}
                    onChange={(e) => setCountMax(e.target.value)}
                    className="font-mono-num mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </label>
              </div>

              {/* Needs Chips */}
              <div>
                <div className="text-xs font-bold text-slate-300">Needs</div>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {NEED_OPTIONS.map((item) => {
                    const active = needs.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleItem(needs, setNeeds, item)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold capitalize transition ${
                          active
                            ? "border-amber-400 bg-amber-400/20 text-amber-200"
                            : "border-slate-700 bg-slate-900 text-slate-400 hover:text-white"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Vulnerable Groups Chips */}
              <div>
                <div className="text-xs font-bold text-slate-300">Vulnerable Groups Present</div>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {GROUP_OPTIONS.map((item) => {
                    const active = groups.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleItem(groups, setGroups, item)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold capitalize transition ${
                          active
                            ? "border-rose-400 bg-rose-500/20 text-rose-200"
                            : "border-slate-700 bg-slate-900 text-slate-400 hover:text-white"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Urgency */}
              <div>
                <div className="text-xs font-bold text-slate-300">Urgency</div>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {URGENCY_OPTIONS.map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setUrgency(u)}
                      className={`rounded-xl border py-2 text-xs font-bold capitalize transition ${
                        urgency === u
                          ? u === "high"
                            ? "border-orange-500 bg-orange-500/25 text-orange-200"
                            : "border-amber-400 bg-amber-400/20 text-amber-200"
                          : "border-slate-700 bg-slate-900 text-slate-400"
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Privacy reminder */}
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-[11px] text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Privacy enforced: only counts, groups, and public landmarks are stored — never photos or names.</span>
          </div>

          {/* Expandable AWS Bedrock JSON & 300m Context Trace (Judge / Developer Inspector) */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70">
            <button
              type="button"
              onClick={() => setShowTrace((v) => !v)}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-bold text-slate-300 hover:text-amber-300"
            >
              <span className="inline-flex items-center gap-1.5">
                <Code2 className="h-3.5 w-3.5 text-sky-400" />
                AWS Pipeline Trace · Bedrock JSON & 300m Pin Context ({job.nearbyPins?.length || 0} nearby)
              </span>
              {showTrace ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {showTrace && (
              <div className="space-y-2 border-t border-slate-800 px-3.5 py-3 font-mono-num text-[11px]">
                <div className="text-slate-400">
                  Pipeline: S3 Audio → Amazon Transcribe → 300m Geo-Context → Amazon Bedrock → Validator
                </div>
                <pre className="max-h-44 overflow-auto rounded-xl bg-[#0B1120] p-2.5 text-[10px] leading-relaxed text-emerald-300">
                  {JSON.stringify(
                    {
                      nearbyPinsInjected: (job.nearbyPins || []).map((p) => ({
                        pinId: p.pinId,
                        area: p.areaName,
                        distanceMeters: p.distanceMeters,
                      })),
                      validatedBedrockOutput: job.aiResult,
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
            )}
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-800 bg-slate-950/70 px-5 py-3.5">
          <div className="hidden items-center gap-1 font-mono-num text-[11px] text-slate-500 sm:flex">
            <MapPin className="h-3.5 w-3.5 text-amber-400" />
            {job.lat.toFixed(4)}, {job.lng.toFixed(4)}
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => handlePrimarySubmit(false)}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-300 disabled:opacity-50 sm:flex-none"
          >
            <CheckCircle2 className="h-4 w-4" />
            {saving ? "Saving..." : meta.cta}
          </button>
        </div>
      </div>
    </div>
  );
}
