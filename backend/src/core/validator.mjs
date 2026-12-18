/**
 * Strict AI JSON sanitizer + privacy scrubber + never-block fallback.
 */

export const ALLOWED_ACTIONS = ["new_pin", "confirm_update", "partial_delivery", "spot_empty"];
export const ALLOWED_GROUPS = ["children", "elderly", "women", "disabled"];
export const ALLOWED_NEEDS = ["blankets", "food", "warm clothes", "medical"];
export const ALLOWED_URGENCY = ["low", "medium", "high"];

export function makeFallbackAiResult(reason = "Could not parse AI response; please review manually.") {
  return {
    fallback: true,
    fallbackReason: reason,
    action: "new_pin",
    matchedPinId: null,
    matchReason: null,
    countMin: null,
    countMax: null,
    delivered: { blankets: 0, food: 0, warmClothes: 0 },
    groups: [],
    needs: [],
    urgency: "medium",
    landmarkHint: null,
  };
}

function sanitizeCount(val) {
  if (val === null || val === undefined || val === "") return null;
  const n = Number(val);
  if (!Number.isFinite(n)) return null;
  const rounded = Math.round(n);
  if (rounded < 0 || rounded > 100) return Math.max(0, Math.min(100, rounded));
  return rounded;
}

function sanitizeDeliveredCount(val) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(50, Math.round(n));
}

function scrubPii(text) {
  if (typeof text !== "string") return null;
  const cleaned = text
    .replace(/\b(?:\+?91[\s-]?)?[6-9]\d{9}\b/g, "[redacted]")
    .replace(/\b\d{10,12}\b/g, "[redacted]")
    .trim();
  return cleaned ? cleaned.slice(0, 140) : null;
}

export function validateAiPayload(rawInput, nearbyPins = []) {
  try {
    let parsed = rawInput;
    if (typeof rawInput === "string") {
      const stripped = rawInput
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

      // Extract outermost JSON object if model wrapped text around it
      const firstBrace = stripped.indexOf("{");
      const lastBrace = stripped.lastIndexOf("}");
      const jsonSlice =
        firstBrace !== -1 && lastBrace > firstBrace ? stripped.slice(firstBrace, lastBrace + 1) : stripped;

      parsed = JSON.parse(jsonSlice);
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return makeFallbackAiResult("AI returned non-object payload.");
    }

    const nearbyIds = new Set((nearbyPins || []).map((p) => p.pinId));
    let action = ALLOWED_ACTIONS.includes(parsed.action) ? parsed.action : "new_pin";
    let matchedPinId =
      typeof parsed.matchedPinId === "string" && nearbyIds.has(parsed.matchedPinId)
        ? parsed.matchedPinId
        : null;

    if (action !== "new_pin" && !matchedPinId) {
      action = "new_pin";
    }

    let countMin = sanitizeCount(parsed.countMin);
    let countMax = sanitizeCount(parsed.countMax);
    if (countMin !== null && countMax === null) countMax = countMin;
    if (countMax !== null && countMin === null) countMin = countMax;
    if (countMin !== null && countMax !== null && countMin > countMax) {
      [countMin, countMax] = [countMax, countMin];
    }

    const rawDelivered = parsed.delivered && typeof parsed.delivered === "object" ? parsed.delivered : {};
    const delivered = {
      blankets: sanitizeDeliveredCount(rawDelivered.blankets),
      food: sanitizeDeliveredCount(rawDelivered.food),
      warmClothes: sanitizeDeliveredCount(rawDelivered.warmClothes),
    };

    const groups = Array.isArray(parsed.groups)
      ? [...new Set(parsed.groups.map((g) => String(g).toLowerCase().trim()).filter((g) => ALLOWED_GROUPS.includes(g)))]
      : [];

    const needs = Array.isArray(parsed.needs)
      ? [...new Set(parsed.needs.map((n) => String(n).toLowerCase().trim()).filter((n) => ALLOWED_NEEDS.includes(n)))]
      : [];

    const urgency = ALLOWED_URGENCY.includes(parsed.urgency) ? parsed.urgency : "medium";

    return {
      fallback: false,
      action,
      matchedPinId,
      matchReason: matchedPinId && typeof parsed.matchReason === "string" ? parsed.matchReason.slice(0, 180) : null,
      countMin,
      countMax,
      delivered,
      groups,
      needs,
      urgency,
      landmarkHint: scrubPii(parsed.landmarkHint),
    };
  } catch (err) {
    return makeFallbackAiResult(`Invalid JSON from AI: ${err.message}`);
  }
}
