/**
 * Indore Municipal Corporation (IMC) Rain Basera (Night Shelter) reference locations
 * & winter-night emergency helplines for Indore.
 */

export const INDORE_SHELTERS = [
  {
    id: "sh_sarwate",
    name: "Sarwate Bus Stand Rain Basera",
    area: "Sarwate / Railway Station",
    lat: 22.7153,
    lng: 75.8691,
    capacity: 60,
    type: "IMC Municipal Night Shelter",
    helpline: "0731-2535555",
  },
  {
    id: "sh_myh",
    name: "MY Hospital Campus Rain Basera",
    area: "MY Hospital Road",
    lat: 22.7146,
    lng: 75.8812,
    capacity: 80,
    type: "Hospital Attendant & Night Shelter",
    helpline: "108",
  },
  {
    id: "sh_gangwal",
    name: "Gangwal Bus Stand Rain Basera",
    area: "Gangwal / Rajwada West",
    lat: 22.7149,
    lng: 75.8398,
    capacity: 50,
    type: "IMC Municipal Night Shelter",
    helpline: "0731-2535555",
  },
  {
    id: "sh_vijaynagar",
    name: "Vijay Nagar Community Night Shelter",
    area: "Vijay Nagar / Scheme 54",
    lat: 22.7512,
    lng: 75.8904,
    capacity: 40,
    type: "IMC Winter Night Shelter",
    helpline: "0731-2535555",
  },
  {
    id: "sh_navlakha",
    name: "Navlakha Bus Stand Rain Basera",
    area: "Navlakha / Bhawarkua",
    lat: 22.7015,
    lng: 75.8736,
    capacity: 55,
    type: "IMC Municipal Night Shelter",
    helpline: "0731-2535555",
  },
];

export function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

export function findNearestShelter(lat, lng) {
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  let best = null;
  for (const sh of INDORE_SHELTERS) {
    const distanceKm = haversineKm(lat, lng, sh.lat, sh.lng);
    if (!best || distanceKm < best.distanceKm) {
      best = { ...sh, distanceKm };
    }
  }
  return best;
}
