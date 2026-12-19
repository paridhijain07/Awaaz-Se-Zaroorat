/**
 * Read-time enrichment for Awaaz Se Zaroorat pins:
 * - Resolves time-boxed claim expiry (zero ghost claims, no cron needed)
 * - Computes dynamic confidence + freshness tier (tonight / recent / stale)
 * - Computes cold-night priority score (0-100)
 */

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function enrichPin(pin, options = {}) {
  const now = options.now instanceof Date ? options.now : new Date(options.now || Date.now());
  const tempCelsius = typeof options.tempCelsius === "number" ? options.tempCelsius : 9;

  const confirmations = Array.isArray(pin.confirmations) ? pin.confirmations : [];
  const deliveries = Array.isArray(pin.deliveries) ? pin.deliveries : [];

  // 1. Resolve time-boxed claim expiry at read time
  let effectiveStatus = pin.status || "open";
  let claimExpired = false;
  let claimMinutesLeft = null;
  let activeClaim = null;

  if (pin.status === "claimed" && pin.claim?.expiresAt) {
    const expiresMs = new Date(pin.claim.expiresAt).getTime();
    const diffMs = expiresMs - now.getTime();
    if (diffMs <= 0) {
      claimExpired = true;
      effectiveStatus = deliveries.length > 0 ? "partial" : "open";
    } else {
      claimMinutesLeft = Math.max(1, Math.ceil(diffMs / 60_000));
      activeClaim = pin.claim;
    }
  } else if (pin.status === "open" && deliveries.length > 0) {
    effectiveStatus = "partial";
  }

  // 2. Dynamic confidence & freshness tier
  const lastActivityIso = pin.lastActivityAt || pin.createdAt || now.toISOString();
  const hoursSinceActivity = Math.max(0, (now.getTime() - new Date(lastActivityIso).getTime()) / 3_600_000);
  const daysSinceActivity = hoursSinceActivity / 24;

  const base = 0.4;
  // Deduplicate confirmations per volunteer; Verified Scouts & Guardians carry 0.20 weight
  const trustMap = options.trustWeightByVolunteerId || {};
  const uniqueIds = [...new Set(confirmations.map((c) => c?.volunteerId || c?.name || "").filter(Boolean))];
  const rawBoost = uniqueIds.reduce((sum, id) => sum + (trustMap[id] ?? 0.15), 0);
  const confirmBoost = Math.min(0.45, Number(rawBoost.toFixed(2)));
  const tonightBonus = hoursSinceActivity <= 8 ? 0.1 : 0;
  const agePenalty = Math.max(0, (daysSinceActivity - 0.33) * 0.12);

  const confidence = Number(clamp(base + confirmBoost + tonightBonus - agePenalty, 0.05, 1.0).toFixed(2));

  const freshnessTier =
    hoursSinceActivity <= 8 ? "tonight" : hoursSinceActivity <= 30 ? "recent" : "stale";

  const isFaded =
    (effectiveStatus === "open" || effectiveStatus === "partial") &&
    (confidence < 0.35 || freshnessTier === "stale");

  // 3. Cold-night priority score (0-100)
  const urgencyWeights = { high: 30, medium: 18, low: 8 };
  const urgencyScore = urgencyWeights[pin.urgency] ?? 18;

  const groups = Array.isArray(pin.groups) ? pin.groups : [];
  let groupScore = 0;
  if (groups.includes("children")) groupScore += 15;
  if (groups.includes("elderly")) groupScore += 10;
  if (groups.includes("disabled") || groups.includes("women")) groupScore += 5;
  groupScore = Math.min(25, groupScore);

  const coldFactor = clamp((16 - tempCelsius) * 1.5, 0, 15);
  const confidenceScore = Math.round(confidence * 20);
  const hoursOpen = Math.max(0, (now.getTime() - new Date(pin.createdAt || lastActivityIso).getTime()) / 3_600_000);
  const waitBoost = freshnessTier === "tonight" ? Math.min(10, Math.round(hoursOpen * 2)) : 0;

  const priorityScore =
    effectiveStatus === "served" || effectiveStatus === "cleared"
      ? 0
      : Math.round(clamp(urgencyScore + groupScore + coldFactor + confidenceScore + waitBoost, 0, 100));

  return {
    ...pin,
    confirmations,
    deliveries,
    activeClaim,
    effectiveStatus,
    claimExpired,
    claimMinutesLeft,
    confidence,
    freshnessTier,
    isFaded,
    hoursSinceActivity: Number(hoursSinceActivity.toFixed(1)),
    priorityScore,
  };
}

function deterministicHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Server-side Fog-of-Warmth enforcement:
 * Unclaimed open/partial pins never expose exact street coordinates or landmarkHint
 * to the browser. Coordinates are shifted deterministically within ~180m and
 * landmarkHint is redacted until a volunteer claims the spot.
 */
export function applyLocationPrivacy(enrichedPin, { privacyEnabled = true } = {}) {
  const status = enrichedPin.effectiveStatus || enrichedPin.status;
  const shouldMask = privacyEnabled && (status === "open" || status === "partial");

  if (!shouldMask) {
    return {
      ...enrichedPin,
      locationPrecision: "exact",
      landmarkLocked: false,
    };
  }

  const hash = deterministicHash(String(enrichedPin.pinId || "pin"));
  const angle = ((hash % 360) * Math.PI) / 180;
  const distDeg = 0.0014 + ((hash % 60) / 100) * 0.0005; // ~150-210m area offset
  const fuzzedLat = Number((enrichedPin.lat + Math.sin(angle) * distDeg).toFixed(4));
  const fuzzedLng = Number((enrichedPin.lng + Math.cos(angle) * distDeg).toFixed(4));

  return {
    ...enrichedPin,
    lat: fuzzedLat,
    lng: fuzzedLng,
    landmarkHint: null,
    locationPrecision: "area",
    landmarkLocked: true,
  };
}
