/**
 * Realistic staged Indore volunteer profiles matching the volunteers referenced in indorePins.mjs.
 * Groups volunteers into realistic Indore campus/NGO circles for team-first impact standings.
 */

export const INDORE_CIRCLES = [
  "Robin Hood Army Indore",
  "IET DAVV Relief",
  "SGSITS NSS",
  "Vijay Nagar Riders",
  "Independent",
];

export const INDORE_ZONES = [
  { id: "vijay_nagar", label: "Vijay Nagar Square" },
  { id: "rajwada", label: "Rajwada Circle" },
  { id: "palasia", label: "Palasia Square" },
  { id: "bhawarkua", label: "Bhawarkua Square" },
  { id: "station", label: "Indore Junction Station" },
];

export const TRANSPORT_MODES = [
  { id: "car", label: "Car / Trunk", defaultBlankets: 8, defaultFood: 6 },
  { id: "two_wheeler", label: "2-Wheeler", defaultBlankets: 3, defaultFood: 4 },
  { id: "on_foot", label: "On Foot", defaultBlankets: 2, defaultFood: 2 },
];

export function createIndoreSeedVolunteers(now = new Date()) {
  const joined = new Date(now.getTime() - 1000 * 60 * 60 * 24 * 5).toISOString();

  return [
    {
      volunteerId: "vol_aarav",
      name: "Aarav Sharma",
      email: "aarav@indorerelief.example",
      circle: "IET DAVV Relief",
      zone: "rajwada",
      transport: "two_wheeler",
      pledgeAcceptedAt: joined,
      createdAt: joined,
    },
    {
      volunteerId: "vol_priya",
      name: "Priya Verma",
      email: "priya@indorerelief.example",
      circle: "Robin Hood Army Indore",
      zone: "rajwada",
      transport: "car",
      pledgeAcceptedAt: joined,
      createdAt: joined,
    },
    {
      volunteerId: "vol_kabir",
      name: "Kabir Joshi",
      email: "kabir@indorerelief.example",
      circle: "SGSITS NSS",
      zone: "station",
      transport: "two_wheeler",
      pledgeAcceptedAt: joined,
      createdAt: joined,
    },
    {
      volunteerId: "vol_neha",
      name: "Neha Patidar",
      email: "neha@indorerelief.example",
      circle: "Robin Hood Army Indore",
      zone: "palasia",
      transport: "car",
      pledgeAcceptedAt: joined,
      createdAt: joined,
    },
    {
      volunteerId: "vol_rohan",
      name: "Rohan Malviya",
      email: "rohan@indorerelief.example",
      circle: "SGSITS NSS",
      zone: "station",
      transport: "car",
      pledgeAcceptedAt: joined,
      createdAt: joined,
    },
    {
      volunteerId: "vol_meera",
      name: "Meera Tiwari",
      email: "meera@indorerelief.example",
      circle: "IET DAVV Relief",
      zone: "bhawarkua",
      transport: "two_wheeler",
      pledgeAcceptedAt: joined,
      createdAt: joined,
    },
    {
      volunteerId: "vol_dev",
      name: "Dev Rathore",
      email: "dev@indorerelief.example",
      circle: "Vijay Nagar Riders",
      zone: "palasia",
      transport: "two_wheeler",
      pledgeAcceptedAt: joined,
      createdAt: joined,
    },
    {
      volunteerId: "vol_ananya",
      name: "Ananya Jain",
      email: "ananya@indorerelief.example",
      circle: "Vijay Nagar Riders",
      zone: "vijay_nagar",
      transport: "car",
      pledgeAcceptedAt: joined,
      createdAt: joined,
    },
    {
      volunteerId: "vol_siddharth",
      name: "Siddharth Chouhan",
      email: "siddharth@indorerelief.example",
      circle: "Robin Hood Army Indore",
      zone: "vijay_nagar",
      transport: "car",
      pledgeAcceptedAt: joined,
      createdAt: joined,
    },
    {
      volunteerId: "vol_harsh",
      name: "Harsh Yadav",
      email: "harsh@indorerelief.example",
      circle: "IET DAVV Relief",
      zone: "bhawarkua",
      transport: "two_wheeler",
      pledgeAcceptedAt: joined,
      createdAt: joined,
    },
    {
      volunteerId: "vol_riya",
      name: "Riya Agrawal",
      email: "riya@indorerelief.example",
      circle: "Vijay Nagar Riders",
      zone: "palasia",
      transport: "car",
      pledgeAcceptedAt: joined,
      createdAt: joined,
    },
  ];
}
