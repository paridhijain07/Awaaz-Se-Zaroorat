/**
 * Generates "Tonight's AI Dispatch Brief" (Spoken Hindi briefing + Privacy-safe WhatsApp blast).
 * Uses Amazon Bedrock Converse API in AWS mode (or deterministic synthesis locally / on fallback).
 */

export function buildLocalNightBrief(enrichedPins, { tempCelsius = 9, city = "Indore" } = {}) {
  const active = (enrichedPins || []).filter(
    (p) => p.effectiveStatus === "open" || p.effectiveStatus === "partial"
  );
  const claimed = (enrichedPins || []).filter((p) => p.effectiveStatus === "claimed");
  const served = (enrichedPins || []).filter((p) => p.effectiveStatus === "served");

  const sorted = [...active].sort((a, b) => (b.priorityScore || 0) - (a.priorityScore || 0));
  const topSpots = sorted.slice(0, 3);

  const peopleMin = active.reduce((s, p) => s + (p.countMin || 2), 0);
  const peopleMax = active.reduce((s, p) => s + (p.countMax || p.countMin || 3), 0);
  const blanketsNeeded = active
    .filter((p) => !p.needs?.length || p.needs.includes("blankets"))
    .reduce((s, p) => s + (p.countMax || p.countMin || 3), 0);
  const foodNeeded = active
    .filter((p) => p.needs?.includes("food"))
    .reduce((s, p) => s + (p.countMax || p.countMin || 3), 0);
  const medicalSpots = active.filter((p) => p.needs?.includes("medical"));
  const kidSpots = active.filter((p) => p.groups?.includes("children"));

  const topNames = topSpots.map((p) => p.areaName).join(", ");

  const spokenHindi =
    active.length === 0
      ? `Namaste ${city} volunteers! Bahut shukriya — aaj raat ke sabhi reported spots cover ho chuke hain.`
      : `Namaste ${city} volunteers! Aaj raat ${tempCelsius} degree thand hai. Abhi ${active.length} jagah par lagbhag ${peopleMin} se ${peopleMax} log madad ke intezaar mein hain. Sabse zaroori spots hain: ${topNames}.${
          kidSpots.length ? ` ${kidSpots.length} jagah par bachche bhi hain.` : ""
        }${
          medicalSpots.length ? ` Dhyaan dein: ${medicalSpots[0].areaName} par medical madad ki zaroorat hai.` : ""
        } Kul lagbhag ${blanketsNeeded} kambal aur ${foodNeeded} khane ke packets chahiye. Claim karke niklein taaki koi spot chhoote nahi.`;

  const whatsappLines = [
    `🧣 *Awaaz Se Zaroorat — ${city} Night Relief Brief*`,
    `🌡️ Tonight: ${tempCelsius}°C${tempCelsius <= 5 ? " (COLD WAVE ALERT)" : ""} | Active spots: ${active.length} | Claimed: ${claimed.length} | Served: ${served.length}`,
    `👥 Estimated uncovered: *~${peopleMin}–${peopleMax} people*`,
    `📦 Rough need tonight: *~${blanketsNeeded} blankets* · *~${foodNeeded} food packets*`,
    "",
    `🔥 *Top Priority Areas (Area-level only — claim in app to unlock exact landmark):*`,
    ...topSpots.map((p, i) => {
      const range =
        p.countMin == null ? "Some people" : p.countMin === p.countMax ? `${p.countMin} people` : `${p.countMin}–${p.countMax} people`;
      const tags = [...(p.groups || []), ...(p.needs || [])].join(", ");
      return `${i + 1}. *${p.areaName}* — ${range} (${tags || "blankets"}) [P${p.priorityScore}]`;
    }),
    ...(medicalSpots.length
      ? ["", `🚨 *Medical Alert:* ${medicalSpots.map((m) => m.areaName).join(", ")} (Call 108 if critical)`]
      : []),
    "",
    `🛡️ _Privacy-safe brief: zero photos, zero personal names. Open Awaaz Se Zaroorat to claim a spot or plan your trunk run._`,
  ];

  return {
    city,
    tempCelsius,
    generatedBy: "dispatch-engine",
    stats: {
      openSpots: active.length,
      claimedSpots: claimed.length,
      servedSpots: served.length,
      peopleMin,
      peopleMax,
      blanketsNeeded,
      foodNeeded,
      medicalAlerts: medicalSpots.length,
    },
    topSpots: topSpots.map((p) => ({
      pinId: p.pinId,
      areaName: p.areaName,
      priorityScore: p.priorityScore,
      countMin: p.countMin,
      countMax: p.countMax,
      groups: p.groups,
      needs: p.needs,
    })),
    spokenHindi,
    whatsappMessage: whatsappLines.join("\n"),
    generatedAt: new Date().toISOString(),
  };
}
