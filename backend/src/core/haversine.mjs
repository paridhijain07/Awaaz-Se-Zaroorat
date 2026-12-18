/**
 * Haversine geo utilities for:
 * - 100 m duplicate prompt when creating a new pin
 * - 300 m nearby-pin lookup injected into Amazon Bedrock for context-aware updates
 */

const EARTH_RADIUS_M = 6_371_000;

function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

export function haversineMeters(lat1, lng1, lat2, lng2) {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_M * c);
}

export function findNearbyActivePins(enrichedPins, lat, lng, radiusMeters = 300) {
  if (typeof lat !== "number" || typeof lng !== "number") return [];

  return enrichedPins
    .filter((pin) => {
      const status = pin.effectiveStatus || pin.status;
      return status === "open" || status === "partial" || status === "claimed";
    })
    .map((pin) => ({
      pinId: pin.pinId,
      areaName: pin.areaName || "Unnamed spot",
      landmarkHint: pin.landmarkHint || "",
      status: pin.effectiveStatus || pin.status,
      countMin: pin.countMin,
      countMax: pin.countMax,
      groups: pin.groups || [],
      needs: pin.needs || [],
      urgency: pin.urgency || "medium",
      lat: pin.lat,
      lng: pin.lng,
      distanceMeters: haversineMeters(lat, lng, pin.lat, pin.lng),
    }))
    .filter((item) => item.distanceMeters <= radiusMeters)
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .slice(0, 5);
}

export function findDuplicateCandidate(enrichedPins, lat, lng, thresholdMeters = 100) {
  const nearby = findNearbyActivePins(enrichedPins, lat, lng, thresholdMeters);
  return nearby.length > 0 ? nearby[0] : null;
}
