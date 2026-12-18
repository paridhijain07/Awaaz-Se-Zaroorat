/**
 * "My Trunk Tonight" — Smart Night-Run Planner for Indore.
 * Selects an optimal 2-3 stop micro-route balancing:
 *   priorityScore x inventory match / (travelMinutes + serviceMinutes)
 * Returns ordered stops + staggered ETAs for one-tap "Claim Entire Run".
 */

import { haversineMeters } from "./haversine.mjs";

const SERVICE_MINUTES_PER_STOP = 8;
const AVG_NIGHT_SPEED_KMH = 22;
const ROAD_CIRCUITY_FACTOR = 1.35;

function estimateTravel(lat1, lng1, lat2, lng2) {
  const straightMeters = haversineMeters(lat1, lng1, lat2, lng2);
  const roadKm = (straightMeters / 1000) * ROAD_CIRCUITY_FACTOR;
  const minutes = Math.max(4, Math.round((roadKm / AVG_NIGHT_SPEED_KMH) * 60));
  return {
    distanceKm: Number(roadKm.toFixed(1)),
    travelMinutes: minutes,
  };
}

function computeInventoryMatch(pin, remaining) {
  const needs = Array.isArray(pin.needs) && pin.needs.length > 0 ? pin.needs : ["blankets"];
  const targetPeople = pin.countMax || pin.countMin || 3;

  const drop = { blankets: 0, food: 0, warmClothes: 0 };
  let matchedNeedTypes = 0;

  if (needs.includes("blankets") && remaining.blankets > 0) {
    drop.blankets = Math.min(remaining.blankets, targetPeople);
    matchedNeedTypes += 1;
  }
  if (needs.includes("food") && remaining.food > 0) {
    drop.food = Math.min(remaining.food, targetPeople);
    matchedNeedTypes += 1;
  }
  if (needs.includes("warm clothes") && remaining.warmClothes > 0) {
    drop.warmClothes = Math.min(remaining.warmClothes, targetPeople);
    matchedNeedTypes += 1;
  }

  const totalDropped = drop.blankets + drop.food + drop.warmClothes;
  if (totalDropped === 0) {
    return { eligible: false, coverage: 0, drop };
  }

  const coverage = Math.min(1, matchedNeedTypes / Math.max(1, needs.length));
  return { eligible: true, coverage, drop };
}

function buildStopReason(pin, distanceKm) {
  const parts = [];
  if (pin.groups?.includes("children")) parts.push("Children present");
  else if (pin.groups?.includes("elderly")) parts.push("Elderly present");
  if (pin.needs?.includes("medical")) parts.push("Medical alert");
  if (pin.urgency === "high") parts.push("High urgency");

  if (pin.hoursSinceActivity <= 1.5) {
    const mins = Math.max(5, Math.round(pin.hoursSinceActivity * 60));
    parts.push(`Verified ${mins}m ago`);
  } else if (pin.freshnessTier === "tonight") {
    parts.push(`Active ${pin.hoursSinceActivity}h ago`);
  }

  parts.push(`${distanceKm} km away`);
  return parts.slice(0, 4).join(" · ");
}

export function planNightRun(enrichedPins, input = {}) {
  const startLat = typeof input.startLat === "number" ? input.startLat : 22.7533;
  const startLng = typeof input.startLng === "number" ? input.startLng : 75.8937;
  const timeBudgetMinutes = Math.max(20, Math.min(180, Number(input.timeBudgetMinutes) || 60));
  const maxStops = Math.max(1, Math.min(4, Number(input.maxStops) || 3));

  const remaining = {
    blankets: Math.max(0, Number(input.blankets) || 0),
    food: Math.max(0, Number(input.food) || 0),
    warmClothes: Math.max(0, Number(input.warmClothes) || 0),
  };

  let candidates = (enrichedPins || []).filter(
    (p) => (p.effectiveStatus === "open" || p.effectiveStatus === "partial") && (p.confidence ?? 0.4) >= 0.25
  );

  let currentLat = startLat;
  let currentLng = startLng;
  let elapsedMinutes = 0;
  let totalDistanceKm = 0;
  let peopleCoveredMin = 0;
  let peopleCoveredMax = 0;
  const allocation = { blanketsUsed: 0, foodUsed: 0, warmClothesUsed: 0 };
  const stops = [];

  for (let order = 1; order <= maxStops; order += 1) {
    let best = null;

    for (const pin of candidates) {
      const match = computeInventoryMatch(pin, remaining);
      if (!match.eligible) continue;

      const { distanceKm, travelMinutes } = estimateTravel(currentLat, currentLng, pin.lat, pin.lng);
      const stopDuration = travelMinutes + SERVICE_MINUTES_PER_STOP;
      if (elapsedMinutes + stopDuration > timeBudgetMinutes && stops.length > 0) continue;

      const score = ((pin.priorityScore || 50) * (0.6 + 0.4 * match.coverage)) / stopDuration;

      if (!best || score > best.score) {
        best = { pin, match, distanceKm, travelMinutes, stopDuration, score };
      }
    }

    if (!best) break;

    elapsedMinutes += best.stopDuration;
    totalDistanceKm += best.distanceKm;
    currentLat = best.pin.lat;
    currentLng = best.pin.lng;

    remaining.blankets -= best.match.drop.blankets;
    remaining.food -= best.match.drop.food;
    remaining.warmClothes -= best.match.drop.warmClothes;

    allocation.blanketsUsed += best.match.drop.blankets;
    allocation.foodUsed += best.match.drop.food;
    allocation.warmClothesUsed += best.match.drop.warmClothes;

    peopleCoveredMin += best.pin.countMin || 2;
    peopleCoveredMax += best.pin.countMax || best.pin.countMin || 3;

    const etaBuffer = order === 1 ? 25 : order === 2 ? 35 : 40;
    const minEta = order === 1 ? 35 : order === 2 ? 60 : 90;
    const suggestedEtaMinutes = Math.min(150, Math.max(minEta, elapsedMinutes + etaBuffer));

    stops.push({
      order,
      pinId: best.pin.pinId,
      areaName: best.pin.areaName,
      landmarkHint: best.pin.landmarkHint,
      lat: best.pin.lat,
      lng: best.pin.lng,
      countMin: best.pin.countMin,
      countMax: best.pin.countMax,
      groups: best.pin.groups || [],
      needs: best.pin.needs || [],
      urgency: best.pin.urgency,
      confidence: best.pin.confidence,
      priorityScore: best.pin.priorityScore,
      distanceKm: best.distanceKm,
      travelMinutes: best.travelMinutes,
      suggestedEtaMinutes,
      dropItems: best.match.drop,
      reason: buildStopReason(best.pin, best.distanceKm),
    });

    candidates = candidates.filter((p) => p.pinId !== best.pin.pinId);
  }

  return {
    start: { lat: startLat, lng: startLng },
    summary: {
      stopCount: stops.length,
      estimatedMinutes: elapsedMinutes,
      totalDistanceKm: Number(totalDistanceKm.toFixed(1)),
      peopleCoveredMin,
      peopleCoveredMax,
      allocation,
      remainingInventory: remaining,
    },
    stops,
    routeCoords: [[startLat, startLng], ...stops.map((s) => [s.lat, s.lng])],
  };
}
