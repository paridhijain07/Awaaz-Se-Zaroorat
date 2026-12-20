/**
 * Hands-Free Hindi Voice Assistant ("Awaaz Copilot") for volunteers on winter night runs.
 * Answers Hinglish/Hindi/English queries grounded strictly in live Indore pins and
 * returns an executable UI intent (focus_pin | plan_run | medical_alert | night_brief | general).
 */

import { buildLocalNightBrief } from "./nightBrief.mjs";

export const ASSISTANT_SYSTEM_PROMPT = `You are "Awaaz Copilot", a concise, warm, hands-free Hindi/Hinglish voice assistant inside "Awaaz Se Zaroorat" for winter-night relief volunteers in Indore.

You are given:
1. A volunteer's spoken question in Hindi, Hinglish, or English.
2. Current live Indore relief pins (area-level only — NEVER reveal personal names or phone numbers).
3. Tonight's temperature in Celsius.

Return ONLY valid JSON matching this exact schema (no markdown fences):
{
  "replyHindi": "Short 1-2 sentence natural Hinglish/Hindi spoken response (under 35 words) suitable for text-to-speech while driving.",
  "replyEnglish": "Concise 1-sentence English translation.",
  "intent": "focus_pin" | "plan_run" | "medical_alert" | "night_brief" | "general",
  "targetPinId": "pinId from livePins or null",
  "suggestedPlan": { "blankets": integer, "food": integer, "timeBudgetMinutes": integer } or null
}

Rules:
- Only pick targetPinId from the provided livePins list.
- If the user asks where to go with specific blankets/food (e.g. "mere paas 6 kambal hain"), set intent="plan_run" and populate suggestedPlan.
- If asking about medical emergencies, set intent="medical_alert" and pick a pin with "medical" need if any exists.
- If asking for tonight's summary/brief, set intent="night_brief".
- If asking for the most urgent spot, children, elderly, or a specific Indore area, set intent="focus_pin" and pick the best matching open/partial pin.
- Never invent spots that are not in livePins.`;

export function buildAssistantUserPrompt(query, enrichedPins = [], tempCelsius = 9) {
  const compact = enrichedPins
    .filter((p) => p.effectiveStatus !== "cleared")
    .slice(0, 12)
    .map((p) => ({
      pinId: p.pinId,
      areaName: p.areaName,
      status: p.effectiveStatus,
      countMin: p.countMin,
      countMax: p.countMax,
      groups: p.groups,
      needs: p.needs,
      urgency: p.urgency,
      priorityScore: p.priorityScore,
      confidence: p.confidence,
    }));

  return `Tonight in Indore: ${tempCelsius}°C\nLive Pins:\n${JSON.stringify(compact, null, 2)}\n\nVolunteer Question:\n"""\n${String(query || "").trim()}\n"""`;
}

export function validateAssistantReply(rawText, enrichedPins = []) {
  try {
    const stripped = String(rawText || "")
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
    const first = stripped.indexOf("{");
    const last = stripped.lastIndexOf("}");
    const parsed = JSON.parse(first !== -1 && last > first ? stripped.slice(first, last + 1) : stripped);

    const validIds = new Set(enrichedPins.map((p) => p.pinId));
    const allowedIntents = ["focus_pin", "plan_run", "medical_alert", "night_brief", "general"];
    const intent = allowedIntents.includes(parsed.intent) ? parsed.intent : "general";
    const targetPinId = validIds.has(parsed.targetPinId) ? parsed.targetPinId : null;

    return {
      replyHindi: String(parsed.replyHindi || "Aaj raat ke live Indore spots map par dikh rahe hain.").slice(0, 320),
      replyEnglish: String(parsed.replyEnglish || "Live Indore spots are shown on the map.").slice(0, 240),
      intent,
      targetPinId,
      suggestedPlan:
        intent === "plan_run" && parsed.suggestedPlan && typeof parsed.suggestedPlan === "object"
          ? {
              blankets: Math.max(0, Math.min(50, Number(parsed.suggestedPlan.blankets) || 0)),
              food: Math.max(0, Math.min(100, Number(parsed.suggestedPlan.food) || 0)),
              timeBudgetMinutes: Math.max(20, Math.min(120, Number(parsed.suggestedPlan.timeBudgetMinutes) || 60)),
            }
          : null,
    };
  } catch {
    return null;
  }
}

/**
 * Deterministic instant fallback & local-mode assistant engine.
 */
export function runLocalAssistant(query, enrichedPins = [], { tempCelsius = 9 } = {}) {
  const q = String(query || "").trim();
  const lower = q.toLowerCase();
  const active = enrichedPins
    .filter((p) => p.effectiveStatus === "open" || p.effectiveStatus === "partial")
    .sort((a, b) => (b.priorityScore || 0) - (a.priorityScore || 0));

  // 1. Route / Trunk planning query
  if (/(?:route|plan|trunk|mere\s*paas|gaadi|car\s*mein|blankets?\s*hain|kambal\s*hain|कंबल\s*हैं)/i.test(lower)) {
    const bMatch = lower.match(/(\d{1,2})\s*(?:kambal|blanket|कंबल)/i);
    const fMatch = lower.match(/(\d{1,2})\s*(?:khana|food|meal|packet|खाना)/i);
    const tMatch = lower.match(/(\d{2,3})\s*(?:min|minute|मिनट)/i);
    const blankets = bMatch ? Number(bMatch[1]) : 6;
    const food = fMatch ? Number(fMatch[1]) : 4;
    const timeBudgetMinutes = tMatch ? Number(tMatch[1]) : 60;

    return {
      replyHindi: `Samajh gaya! ${blankets} kambal aur ${food} khane ke packets ke liye Indore ka sabse zaroori route bana raha hoon.`,
      replyEnglish: `Got it! Planning the highest-impact Indore route for ${blankets} blankets and ${food} food packets.`,
      intent: "plan_run",
      targetPinId: active[0]?.pinId || null,
      suggestedPlan: { blankets, food, timeBudgetMinutes },
    };
  }

  // 2. Medical emergency query
  if (/(?:medical|dawai|hospital|ambulance|tabiyat|bimar|emergency|तबीयत|अस्पताल)/i.test(lower)) {
    const med = active.find((p) => p.needs?.includes("medical"));
    if (med) {
      return {
        replyHindi: `Medical alert ${med.areaName} par hai — lagbhag ${med.countMin ?? 2} se ${med.countMax ?? 4} log hain. Zaroorat ho toh 108 ambulance call karein.`,
        replyEnglish: `Medical urgency is flagged at ${med.areaName} (${med.countMin ?? 2}–${med.countMax ?? 4} people). Call 108 if critical.`,
        intent: "medical_alert",
        targetPinId: med.pinId,
        suggestedPlan: null,
      };
    }
    return {
      replyHindi: "Abhi kisi bhi open spot par medical emergency flag nahi hai.",
      replyEnglish: "No open spots currently have a medical emergency flagged.",
      intent: "general",
      targetPinId: null,
      suggestedPlan: null,
    };
  }

  // 3. Night summary / brief query
  if (/(?:brief|summary|kitne\s*log|aaj\s*raat|status|update|कुल\s*कितने|सारांश)/i.test(lower)) {
    const brief = buildLocalNightBrief(enrichedPins, { tempCelsius, city: "Indore" });
    return {
      replyHindi: brief.spokenHindi,
      replyEnglish: `${brief.stats.openSpots} active Indore spots tonight (~${brief.stats.peopleMin}–${brief.stats.peopleMax} people needing ~${brief.stats.blanketsNeeded} blankets).`,
      intent: "night_brief",
      targetPinId: active[0]?.pinId || null,
      suggestedPlan: null,
    };
  }

  // 4. Children / Elderly specific query
  if (/(?:bachch|kid|child|बच्च)/i.test(lower)) {
    const kidSpot = active.find((p) => p.groups?.includes("children"));
    if (kidSpot) {
      return {
        replyHindi: `Bachche sabse urgent ${kidSpot.areaName} par hain — ${kidSpot.countMin ?? 3} se ${kidSpot.countMax ?? 5} log, ${(kidSpot.needs || ["kambal"]).join(" aur ")} chahiye.`,
        replyEnglish: `Highest-priority spot with children is ${kidSpot.areaName} (${kidSpot.countMin}–${kidSpot.countMax} people).`,
        intent: "focus_pin",
        targetPinId: kidSpot.pinId,
        suggestedPlan: null,
      };
    }
  }

  if (/(?:buzurg|bujurg|elderly|old|बुजुर्ग)/i.test(lower)) {
    const eldSpot = active.find((p) => p.groups?.includes("elderly"));
    if (eldSpot) {
      return {
        replyHindi: `Buzurgon ke liye sabse zaroori spot ${eldSpot.areaName} hai — ${eldSpot.countMin ?? 3} se ${eldSpot.countMax ?? 5} log hain.`,
        replyEnglish: `Top priority spot with elderly people is ${eldSpot.areaName}.`,
        intent: "focus_pin",
        targetPinId: eldSpot.pinId,
        suggestedPlan: null,
      };
    }
  }

  // 5. Area name mention
  const areaMatch = active.find((p) =>
    p.areaName
      .toLowerCase()
      .split(/\s+/)
      .some((word) => word.length > 3 && lower.includes(word))
  );
  if (areaMatch) {
    return {
      replyHindi: `${areaMatch.areaName} par lagbhag ${areaMatch.countMin ?? 2} se ${areaMatch.countMax ?? 4} log hain. Zaroorat: ${(areaMatch.needs || ["kambal"]).join(" aur ")}.`,
      replyEnglish: `${areaMatch.areaName} has ~${areaMatch.countMin ?? 2}–${areaMatch.countMax ?? 4} people needing ${(areaMatch.needs || ["blankets"]).join(" & ")}.`,
      intent: "focus_pin",
      targetPinId: areaMatch.pinId,
      suggestedPlan: null,
    };
  }

  // 6. Default: top urgent spot
  const top = active[0];
  if (!top) {
    return {
      replyHindi: "Bahut badhiya! Indore ke sabhi reported spots aaj raat cover ho chuke hain.",
      replyEnglish: "All reported Indore spots have been covered tonight!",
      intent: "general",
      targetPinId: null,
      suggestedPlan: null,
    };
  }

  return {
    replyHindi: `Sabse urgent spot ${top.areaName} hai (Priority ${top.priorityScore}/100) — lagbhag ${top.countMin ?? 3} se ${top.countMax ?? 5} log hain, ${(top.needs || ["kambal"]).join(" aur ")} chahiye.`,
    replyEnglish: `Most urgent spot is ${top.areaName} (Priority ${top.priorityScore}/100) with ~${top.countMin}–${top.countMax} people.`,
    intent: "focus_pin",
    targetPinId: top.pinId,
    suggestedPlan: null,
  };
}

/**
 * Builds city-wide Coordinator / Superadmin operational oversight snapshot
 * (strictly zero beneficiary PII — tracks orgs, volunteers, deliveries, claims & ghost alerts).
 */
export function buildCoordinatorOverview(volunteers = [], enrichedPins = [], scoreboard = null) {
  const activePins = enrichedPins.filter((p) => p.effectiveStatus === "open" || p.effectiveStatus === "partial");
  const partialPins = enrichedPins.filter((p) => p.effectiveStatus === "partial");
  const claimedPins = enrichedPins.filter((p) => p.effectiveStatus === "claimed");
  const servedPins = enrichedPins.filter((p) => p.effectiveStatus === "served");
  const clearedPins = enrichedPins.filter((p) => p.effectiveStatus === "cleared");
  const expiredGhostPins = enrichedPins.filter((p) => p.claimExpired);

  let totalBlanketsDelivered = 0;
  let totalFoodDelivered = 0;
  let totalWarmClothesDelivered = 0;
  const auditLog = [];

  for (const p of enrichedPins) {
    if (p.createdAt) {
      auditLog.push({
        id: `${p.pinId}-report`,
        at: p.createdAt,
        type: "VOICE_REPORT",
        areaName: p.areaName,
        volunteerName: p.reportedBy?.name || "Volunteer",
        detail: `Estimated ${p.countMin ?? "?"}–${p.countMax ?? "?"} people · ${(p.needs || []).join(", ")}`,
      });
    }
    for (const [idx, c] of (p.confirmations || []).entries()) {
      auditLog.push({
        id: `${p.pinId}-confirm-${idx}`,
        at: c.at,
        type: "CONFIRMATION",
        areaName: p.areaName,
        volunteerName: c.name,
        detail: `Verified spot (confidence now ${Math.round((p.confidence || 0.4) * 100)}%)`,
      });
    }
    if (p.claim?.claimedAt) {
      auditLog.push({
        id: `${p.pinId}-claim`,
        at: p.claim.claimedAt,
        type: p.claimExpired ? "CLAIM_EXPIRED" : "CLAIM_ACTIVE",
        areaName: p.areaName,
        volunteerName: p.claim.name,
        detail: p.claimExpired
          ? `ETA expired (${p.claim.etaMinutes}m) — auto-reopened`
          : `Claimed with ${p.claim.etaMinutes}m ETA (${p.claimMinutesLeft}m left)`,
      });
    }
    for (const [idx, d] of (p.deliveries || []).entries()) {
      totalBlanketsDelivered += Number(d.blankets) || 0;
      totalFoodDelivered += Number(d.food) || 0;
      totalWarmClothesDelivered += Number(d.warmClothes) || 0;
      auditLog.push({
        id: `${p.pinId}-delivery-${idx}`,
        at: d.at,
        type: "DELIVERY",
        areaName: p.areaName,
        volunteerName: d.name,
        detail: [
          d.blankets ? `${d.blankets} blankets` : null,
          d.food ? `${d.food} meals` : null,
          d.warmClothes ? `${d.warmClothes} warm clothes` : null,
        ]
          .filter(Boolean)
          .join(" + ") + (d.note ? ` · ${d.note}` : ""),
      });
    }
    if (p.servedAt) {
      auditLog.push({
        id: `${p.pinId}-served`,
        at: p.servedAt,
        type: "SERVED",
        areaName: p.areaName,
        volunteerName: p.servedBy?.name || "Volunteer",
        detail: "Spot marked fully served tonight",
      });
    }
  }

  auditLog.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  return {
    generatedAt: new Date().toISOString(),
    city: "Indore",
    kpis: {
      totalPins: enrichedPins.length,
      openSpots: activePins.length,
      partialSpots: partialPins.length,
      claimedSpots: claimedPins.length,
      servedSpots: servedPins.length,
      clearedSpots: clearedPins.length,
      expiredGhostClaims: expiredGhostPins.length,
      totalBlanketsDelivered,
      totalFoodDelivered,
      totalWarmClothesDelivered,
      totalVolunteers: scoreboard?.volunteers?.length ?? volunteers.length,
      totalCircles: scoreboard?.circles?.length ?? 0,
    },
    circles: scoreboard?.circles || [],
    volunteers: scoreboard?.volunteers || [],
    auditLog: auditLog.slice(0, 60),
  };
}
