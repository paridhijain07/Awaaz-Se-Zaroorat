import React, { useEffect, useState } from "react";
import {
  X,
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
  new_pin: { label: "New Relief Spot", cta: "Save Pin to Map" },
  confirm_update: { label: "Context AI · Confirm Existing Spot", cta: "Confirm & Update Spot" },
  partial_delivery: { label: "Context AI · Partial Delivery", cta: "Log Partial Delivery" },
  spot_empty: { label: "Context AI · Spot Empty / Moved", cta: "Mark Spot Empty" },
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
        await onMergeConfirm(matchedPinId, { countMin: cMin, countMax: cMax, needs, transcript });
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
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-white/[0.1] bg-[#13161C] shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E89143]">
              {meta.label}
              {job.aiResult?.fallback ? " · Manual Fallback" : ""}
            </div>
            <h2 className="font-serif-brand mt-1 text-[22px] font-medium text-[#F4F1EA]">
              Review Extracted Report
            </h2>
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
          {matchedPin && action !== "new_pin" && (
            <div className="rounded-2xl border border-[#E89143]/35 bg-[#E89143]/10 p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="font-semibold text-[#F4F1EA]">
                  Matched: {matchedPin.areaName} ({matchedPin.distanceMeters}m away)
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAction("new_pin");
                    setMatchedPinId(null);
                  }}
                  className="rounded-lg border border-white/15 bg-[#13161C] px-2.5 py-1 text-[11px] font-medium text-[#C5C0B6] hover:text-[#F4F1EA]"
                >
                  Save as New Instead
                </button>
              </div>
              {job.aiResult?.matchReason && (
                <p className="mt-1 text-[11px] text-[#C5C0B6]">{job.aiResult.matchReason}</p>
              )}
            </div>
          )}

          {duplicateWarning && (
            <div className="space-y-2.5 rounded-2xl border border-[#E89143]/45 bg-[#181C24] p-3.5 text-xs">
              <div className="flex items-start gap-2">
                <GitMerge className="mt-0.5 h-4 w-4 shrink-0 text-[#E89143]" />
                <div>
                  <div className="font-semibold text-[#F4F1EA]">
                    Same spot as “{duplicateWarning.areaName}” ({duplicateWarning.distanceMeters}m away)?
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#9B968D]">
                    Merging avoids duplicate trips and boosts confidence on the existing spot.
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
                  className="flex-1 rounded-xl bg-[#E89143] py-2 text-xs font-semibold text-[#0C0E12]"
                >
                  Merge as Confirmation
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handlePrimarySubmit(true)}
                  className="rounded-xl border border-white/15 px-3 py-2 text-xs text-[#C5C0B6]"
                >
                  Separate Spot
                </button>
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-[#C5C0B6]">Voice transcript (editable)</label>
              <button
                type="button"
                disabled={reanalyzing}
                onClick={handleReanalyze}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#E89143] hover:text-[#F4B678]"
              >
                <RefreshCw className={`h-3 w-3 ${reanalyzing ? "animate-spin" : ""}`} />
                Re-extract
              </button>
            </div>
            <textarea
              rows={2}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3 py-2 text-xs leading-relaxed text-[#F4F1EA] focus:border-[#E89143] focus:outline-none"
            />
          </div>

          {action === "partial_delivery" && (
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/[0.08] bg-[#181C24] p-3">
              <label className="block text-[11px] text-[#9B968D]">
                Blankets delivered
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={deliveredBlankets}
                  onChange={(e) => setDeliveredBlankets(e.target.value)}
                  className="font-mono-num mt-1 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3 py-2 text-sm text-[#F4F1EA]"
                />
              </label>
              <label className="block text-[11px] text-[#9B968D]">
                Food packets delivered
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={deliveredFood}
                  onChange={(e) => setDeliveredFood(e.target.value)}
                  className="font-mono-num mt-1 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3 py-2 text-sm text-[#F4F1EA]"
                />
              </label>
            </div>
          )}

          {action !== "spot_empty" && (
            <>
              {action === "new_pin" && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-xs text-[#9B968D]">
                    Area name (Indore)
                    <input
                      type="text"
                      value={areaName}
                      onChange={(e) => setAreaName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3 py-2 text-xs text-[#F4F1EA]"
                    />
                  </label>
                  <label className="block text-xs text-[#9B968D]">
                    Public landmark (no names)
                    <input
                      type="text"
                      value={landmarkHint}
                      onChange={(e) => setLandmarkHint(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3 py-2 text-xs text-[#F4F1EA]"
                    />
                  </label>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs text-[#9B968D]">
                  {action === "partial_delivery" ? "Remaining min" : "Min people"}
                  <input
                    type="number"
                    min={0}
                    max={100}
                    placeholder="Optional"
                    value={countMin}
                    onChange={(e) => setCountMin(e.target.value)}
                    className="font-mono-num mt-1 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3 py-2 text-sm text-[#F4F1EA]"
                  />
                </label>
                <label className="block text-xs text-[#9B968D]">
                  {action === "partial_delivery" ? "Remaining max" : "Max people"}
                  <input
                    type="number"
                    min={0}
                    max={100}
                    placeholder="Optional"
                    value={countMax}
                    onChange={(e) => setCountMax(e.target.value)}
                    className="font-mono-num mt-1 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3 py-2 text-sm text-[#F4F1EA]"
                  />
                </label>
              </div>

              <div>
                <div className="text-xs font-medium text-[#9B968D]">Needs</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {NEED_OPTIONS.map((item) => {
                    const active = needs.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleItem(needs, setNeeds, item)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition ${
                          active
                            ? "border-[#E89143] bg-[#E89143]/15 text-[#F4B678]"
                            : "border-white/[0.08] bg-[#181C24] text-[#9B968D] hover:text-[#F4F1EA]"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-[#9B968D]">Vulnerable groups</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {GROUP_OPTIONS.map((item) => {
                    const active = groups.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleItem(groups, setGroups, item)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition ${
                          active
                            ? "border-[#F4F1EA]/50 bg-[#F4F1EA]/12 text-[#F4F1EA]"
                            : "border-white/[0.08] bg-[#181C24] text-[#9B968D] hover:text-[#F4F1EA]"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-[#9B968D]">Urgency</div>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {URGENCY_OPTIONS.map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setUrgency(u)}
                      className={`rounded-xl border py-2 text-xs font-medium capitalize transition ${
                        urgency === u
                          ? "border-[#E89143] bg-[#E89143]/15 text-[#F4B678]"
                          : "border-white/[0.08] bg-[#181C24] text-[#847F76]"
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Expandable AWS Bedrock JSON Trace */}
          <div className="rounded-2xl border border-white/[0.07] bg-[#0F1217]">
            <button
              type="button"
              onClick={() => setShowTrace((v) => !v)}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-medium text-[#9B968D] hover:text-[#F4F1EA]"
            >
              <span className="inline-flex items-center gap-1.5">
                <Code2 className="h-3.5 w-3.5 text-[#E89143]" />
                Bedrock JSON & 300m Context ({job.nearbyPins?.length || 0} nearby)
              </span>
              {showTrace ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {showTrace && (
              <div className="border-t border-white/[0.07] px-3.5 py-3 font-mono-num text-[11px]">
                <pre className="max-h-44 overflow-auto rounded-xl bg-[#0C0E12] p-2.5 text-[10px] leading-relaxed text-[#C5C0B6]">
                  {JSON.stringify(
                    {
                      nearbyPinsInjected: (job.nearbyPins || []).map((p) => ({
                        pinId: p.pinId,
                        area: p.areaName,
                        distanceMeters: p.distanceMeters,
                      })),
                      validatedOutput: job.aiResult,
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-[11px] text-[#7D7870]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#3FB979]" />
            <span>Only counts, needs, and public landmarks are stored — zero photos or names.</span>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-[#E05A47]/35 bg-[#E05A47]/10 p-3 text-xs text-[#F6B4AA]">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#E05A47]" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-white/[0.07] bg-[#0F1217] px-5 py-3.5">
          <div className="hidden items-center gap-1 font-mono-num text-[11px] text-[#6B675F] sm:flex">
            <MapPin className="h-3.5 w-3.5 text-[#E89143]" />
            {job.lat.toFixed(4)}, {job.lng.toFixed(4)}
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => handlePrimarySubmit(false)}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#E89143] px-5 text-sm font-semibold text-[#0C0E12] transition hover:bg-[#F4B678] disabled:opacity-50 sm:flex-none"
          >
            <CheckCircle2 className="h-4 w-4" />
            {saving ? "Saving…" : meta.cta}
          </button>
        </div>
      </div>
    </div>
  );
}
