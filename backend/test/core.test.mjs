import test from "node:test";
import assert from "node:assert/strict";

import { enrichPin, applyLocationPrivacy } from "../src/core/confidence.mjs";
import { haversineMeters, findNearbyActivePins, findDuplicateCandidate } from "../src/core/haversine.mjs";
import { validateAiPayload } from "../src/core/validator.mjs";
import { parseHinglishLocally } from "../src/core/hinglishParser.mjs";
import { planNightRun } from "../src/core/planner.mjs";
import { buildLocalNightBrief } from "../src/core/nightBrief.mjs";
import { computeVolunteerScoreboard } from "../src/core/gamification.mjs";
import { runLocalAssistant, buildCoordinatorOverview } from "../src/core/voiceAssistant.mjs";
import { createIndoreSeedPins } from "../src/seed/indorePins.mjs";
import { createIndoreSeedVolunteers } from "../src/seed/indoreVolunteers.mjs";

test("enrichPin computes confidence boost, stale fade, and auto-expiring ghost claims", () => {
  const now = new Date("2026-12-18T22:00:00+05:30");
  const pins = createIndoreSeedPins(now).map((p) => enrichPin(p, { now, tempCelsius: 9 }));

  const sarwate = pins.find((p) => p.pinId === "pin_ind_03");
  assert.equal(sarwate.freshnessTier, "tonight");
  assert.ok(sarwate.confidence >= 0.75, `expected high confidence, got ${sarwate.confidence}`);
  assert.equal(sarwate.isFaded, false);

  const khajrana = pins.find((p) => p.pinId === "pin_ind_10");
  assert.equal(khajrana.freshnessTier, "stale");
  assert.ok(khajrana.confidence < 0.25, `expected faded confidence, got ${khajrana.confidence}`);
  assert.equal(khajrana.isFaded, true);

  const station = pins.find((p) => p.pinId === "pin_ind_02");
  assert.equal(station.effectiveStatus, "partial");

  // Expired claim automatically reverts to open
  const expiredClaimPin = enrichPin(
    {
      pinId: "pin_ghost",
      status: "claimed",
      claim: {
        volunteerId: "vol_x",
        name: "Test",
        claimedAt: "2026-12-18T19:00:00+05:30",
        expiresAt: "2026-12-18T20:00:00+05:30",
        etaMinutes: 60,
      },
      deliveries: [],
      confirmations: [],
      createdAt: "2026-12-18T18:30:00+05:30",
      lastActivityAt: "2026-12-18T19:00:00+05:30",
    },
    { now, tempCelsius: 9 }
  );
  assert.equal(expiredClaimPin.effectiveStatus, "open");
  assert.equal(expiredClaimPin.claimExpired, true);
});

test("haversine duplicate check and 300m AI context window", () => {
  const pins = createIndoreSeedPins().map((p) => enrichPin(p));
  // 45m from Rajwada Flyover South (22.7186, 75.8551)
  const dup = findDuplicateCandidate(pins, 22.7189, 75.8553, 100);
  assert.equal(dup?.pinId, "pin_ind_01");
  assert.ok(dup.distanceMeters < 100);

  const nearby = findNearbyActivePins(pins, 22.7189, 75.8553, 300);
  assert.ok(nearby.some((p) => p.pinId === "pin_ind_01"));
  assert.ok(haversineMeters(22.7186, 75.8551, 22.7533, 75.8937) > 5000);
});

test("validator strips markdown fences, scrubs phone numbers, and falls back safely", () => {
  const fenced = "```json\n{\"action\":\"new_pin\",\"countMin\":6,\"countMax\":4,\"groups\":[\"children\",\"unknown\"],\"needs\":[\"blankets\"],\"urgency\":\"high\",\"landmarkHint\":\"Call 9876543210 near pillar 4\"}\n```";
  const result = validateAiPayload(fenced, []);
  assert.equal(result.fallback, false);
  assert.equal(result.countMin, 4);
  assert.equal(result.countMax, 6);
  assert.deepEqual(result.groups, ["children"]);
  assert.equal(result.landmarkHint.includes("9876543210"), false);

  const bad = validateAiPayload("not valid json at all", []);
  assert.equal(bad.fallback, true);
  assert.equal(bad.action, "new_pin");
});

test("Hinglish parser handles Devanagari, ranges, partial delivery, confirm, and spot empty", () => {
  const r1 = parseHinglishLocally(
    "Rajwada flyover ke neeche kuch 5-6 log hain, do bachche bhi hain, kambal nahi hai unke paas.",
    []
  );
  assert.equal(r1.action, "new_pin");
  assert.equal(r1.countMin, 5);
  assert.equal(r1.countMax, 6);
  assert.ok(r1.groups.includes("children"));
  assert.ok(r1.needs.includes("blankets"));
  assert.equal(r1.urgency, "high");

  const r2 = parseHinglishLocally(
    "इंदौर रेलवे स्टेशन गेट 1 के बाहर 3 बुजुर्ग बैठे हैं, ठंड बहुत है, कंबल और गरम कपड़े चाहिए।",
    []
  );
  assert.equal(r2.countMin, 3);
  assert.ok(r2.groups.includes("elderly"));
  assert.ok(r2.needs.includes("blankets"));
  assert.ok(r2.needs.includes("warm clothes"));

  const nearbyPin = [{ pinId: "pin_ind_05", areaName: "Bhawarkua", distanceMeters: 45 }];
  const r4 = parseHinglishLocally(
    "Bhawarkua square wale spot pe 2 kambal de diye, abhi 3-4 log aur bache hain jinko kambal chahiye.",
    nearbyPin
  );
  assert.equal(r4.action, "partial_delivery");
  assert.equal(r4.matchedPinId, "pin_ind_05");
  assert.equal(r4.delivered.blankets, 2);
  assert.equal(r4.countMin, 3);
  assert.equal(r4.countMax, 4);

  const r5 = parseHinglishLocally(
    "Palasia flyover ke neeche ab koi nahi hai, sab rain basera chale gaye.",
    [{ pinId: "pin_ind_06", areaName: "Palasia", distanceMeters: 80 }]
  );
  assert.equal(r5.action, "spot_empty");
  assert.equal(r5.matchedPinId, "pin_ind_06");
});

test("My Trunk Tonight planner selects optimal 2-3 stop Indore route within budget", () => {
  const pins = createIndoreSeedPins().map((p) => enrichPin(p, { tempCelsius: 9 }));
  const plan = planNightRun(pins, {
    startLat: 22.7533,
    startLng: 75.8937,
    blankets: 8,
    food: 6,
    warmClothes: 0,
    timeBudgetMinutes: 60,
  });

  assert.ok(plan.stops.length >= 2 && plan.stops.length <= 3, `got ${plan.stops.length} stops`);
  assert.ok(plan.summary.allocation.blanketsUsed <= 8);
  assert.ok(plan.summary.allocation.foodUsed <= 6);
  // First stop near Vijay Nagar should prioritize Vijay Nagar Flyover
  assert.equal(plan.stops[0].pinId, "pin_ind_04");
  assert.ok(plan.stops[0].suggestedEtaMinutes >= 35);
});

test("Tonight's AI Dispatch Brief generates Hindi speech & privacy-safe WhatsApp blast", () => {
  const pins = createIndoreSeedPins().map((p) => enrichPin(p, { tempCelsius: 4 }));
  const brief = buildLocalNightBrief(pins, { tempCelsius: 4, city: "Indore" });

  assert.equal(brief.city, "Indore");
  assert.equal(brief.tempCelsius, 4);
  assert.ok(brief.spokenHindi.includes("Namaste Indore volunteers"));
  assert.ok(brief.whatsappMessage.includes("COLD WAVE ALERT"));
  assert.ok(brief.whatsappMessage.includes("zero photos, zero personal names"));
  assert.ok(brief.topSpots.length === 3);
});

test("applyLocationPrivacy strips landmarkHint and fuzzes coordinates for unclaimed pins on server", () => {
  const pins = createIndoreSeedPins().map((p) => enrichPin(p));
  const openPin = pins.find((p) => p.pinId === "pin_ind_01");
  const claimedPin = pins.find((p) => p.pinId === "pin_ind_06");

  const maskedOpen = applyLocationPrivacy(openPin, { privacyEnabled: true });
  assert.equal(maskedOpen.landmarkHint, null);
  assert.equal(maskedOpen.landmarkLocked, true);
  assert.equal(maskedOpen.locationPrecision, "area");
  assert.notEqual(maskedOpen.lat, openPin.lat);

  const unlockedClaimed = applyLocationPrivacy(claimedPin, { privacyEnabled: true });
  assert.equal(unlockedClaimed.landmarkHint, claimedPin.landmarkHint);
  assert.equal(unlockedClaimed.landmarkLocked, false);
  assert.equal(unlockedClaimed.locationPrecision, "exact");
  assert.equal(unlockedClaimed.lat, claimedPin.lat);
});

test("enrichPin deduplicates repeated confirmations from the same volunteer", () => {
  const now = new Date("2026-12-19T22:00:00+05:30");
  const spamPin = enrichPin(
    {
      pinId: "pin_spam",
      status: "open",
      confirmations: [
        { volunteerId: "vol_same", name: "Same", at: now.toISOString() },
        { volunteerId: "vol_same", name: "Same", at: now.toISOString() },
        { volunteerId: "vol_same", name: "Same", at: now.toISOString() },
      ],
      deliveries: [],
      createdAt: now.toISOString(),
      lastActivityAt: now.toISOString(),
    },
    { now, tempCelsius: 9 }
  );
  // Base 0.40 + 1 unique confirmer (0.15) + tonight bonus (0.10) = 0.65 (NOT 0.95)
  assert.equal(spamPin.confidence, 0.65);
});

test("gamification scoring blocks unconfirmed report spam, penalizes ghost claims, and ranks circles", () => {
  const now = new Date("2026-12-19T22:00:00+05:30");
  const volunteers = createIndoreSeedVolunteers(now);
  const pins = createIndoreSeedPins(now).map((p) => enrichPin(p, { now, tempCelsius: 9 }));

  // Add an unconfirmed report from a brand new user -> must earn 0 pts (anti-spam)
  const testPins = [
    ...pins,
    enrichPin(
      {
        pinId: "pin_unconfirmed_spam",
        status: "open",
        reportedBy: { volunteerId: "vol_spammer", name: "Spammer" },
        confirmations: [
          { volunteerId: "vol_spammer", name: "Spammer", at: now.toISOString() }, // self-confirm ignored!
        ],
        deliveries: [],
        createdAt: now.toISOString(),
        lastActivityAt: now.toISOString(),
      },
      { now }
    ),
    enrichPin(
      {
        pinId: "pin_ghost_test",
        status: "claimed",
        reportedBy: { volunteerId: "vol_aarav", name: "Aarav" },
        confirmations: [],
        deliveries: [],
        claim: {
          volunteerId: "vol_ghoster",
          name: "Ghoster",
          claimedAt: "2026-12-19T18:00:00+05:30",
          expiresAt: "2026-12-19T19:00:00+05:30",
          etaMinutes: 60,
        },
        createdAt: "2026-12-19T17:30:00+05:30",
        lastActivityAt: "2026-12-19T18:00:00+05:30",
      },
      { now }
    ),
  ];

  const board = computeVolunteerScoreboard(volunteers, testPins);
  const spammer = board.volunteers.find((v) => v.volunteerId === "vol_spammer");
  assert.equal(spammer.sevaScore, 0);
  assert.equal(spammer.verifiedReports, 0);
  assert.equal(spammer.confirmations, 0);

  const ghoster = board.volunteers.find((v) => v.volunteerId === "vol_ghoster");
  assert.equal(ghoster.expiredClaims, 1);
  assert.equal(ghoster.reliabilityPct, 0);

  const siddharth = board.volunteers.find((v) => v.volunteerId === "vol_siddharth");
  assert.ok(siddharth.sevaScore >= 80, `expected high score for Siddharth, got ${siddharth.sevaScore}`);
  assert.equal(siddharth.tier.id, "scout");
  assert.ok(board.circles.length >= 4);
});

test("Awaaz Copilot answers Hinglish route/medical queries and Coordinator overview computes audit log", () => {
  const volunteers = createIndoreSeedVolunteers();
  const pins = createIndoreSeedPins().map((p) => enrichPin(p, { tempCelsius: 9 }));

  const routeAns = runLocalAssistant("Mere paas 6 kambal aur 4 khana hai, route banao", pins);
  assert.equal(routeAns.intent, "plan_run");
  assert.equal(routeAns.suggestedPlan.blankets, 6);
  assert.equal(routeAns.suggestedPlan.food, 4);

  const medAns = runLocalAssistant("Medical emergency kahan hai?", pins);
  assert.equal(medAns.intent, "medical_alert");
  assert.equal(medAns.targetPinId, "pin_ind_09");

  const board = computeVolunteerScoreboard(volunteers, pins);
  const overview = buildCoordinatorOverview(volunteers, pins, board);
  assert.equal(overview.kpis.totalPins, 11);
  assert.ok(overview.kpis.totalBlanketsDelivered >= 5);
  assert.ok(overview.auditLog.length >= 15);
});
