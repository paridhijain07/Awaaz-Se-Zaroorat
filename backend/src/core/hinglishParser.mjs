/**
 * Smart deterministic Hindi / Devanagari / Romanized Hinglish / English parser.
 * Used in Local Dev mode (when live AWS Bedrock isn't configured) and as a fast backup.
 * Passes through the exact same validateAiPayload() sanitizer as Amazon Bedrock.
 */

import { validateAiPayload } from "./validator.mjs";

const WORD_NUMBERS = new Map([
  ["ek", 1], ["एक", 1], ["one", 1],
  ["do", 2], ["दो", 2], ["two", 2],
  ["teen", 3], ["तीन", 3], ["three", 3],
  ["char", 4], ["chaar", 4], ["चार", 4], ["four", 4],
  ["paanch", 5], ["panch", 5], ["पांच", 5], ["पाँच", 5], ["five", 5],
  ["chhe", 6], ["che", 6], ["छह", 6], ["six", 6],
  ["saat", 7], ["सात", 7], ["seven", 7],
  ["aath", 8], ["आठ", 8], ["eight", 8],
  ["nau", 9], ["नौ", 9], ["nine", 9],
  ["das", 10], ["दस", 10], ["ten", 10],
]);

function normalizeText(text) {
  return String(text || "")
    .replace(/[०-९]/g, (ch) => String(ch.charCodeAt(0) - 0x0966))
    .replace(/[–—]/g, "-")
    .trim();
}

function extractDeliveredItems(text) {
  const delivered = { blankets: 0, food: 0, warmClothes: 0 };
  const lower = text.toLowerCase();

  // Only count as delivered if delivery verbs appear
  const hasDeliveryVerb =
    /(?:de\s*diye|de\s*diya|baant\s*diye|bant\s*diye|diye\s*hain|delivered|gave|handed|दे\s*दिए|दे\s*दिया|बांट\s*दिए|बाँट\s*दिए)/i.test(
      lower
    );
  if (!hasDeliveryVerb) return { hasDeliveryVerb: false, delivered };

  const blanketMatch = lower.match(/(\d+)\s*(?:kambal|blankets?|कंबल)/i);
  if (blanketMatch) delivered.blankets = Number(blanketMatch[1]);

  const foodMatch = lower.match(/(\d+)\s*(?:packets?\s*)?(?:khana|food|meals?|roti|packets?|खाना)/i);
  if (foodMatch) delivered.food = Number(foodMatch[1]);

  const clothesMatch = lower.match(/(\d+)\s*(?:garam\s*kapde|jackets?|sweaters?|warm\s*clothes|गरम\s*कपड़े)/i);
  if (clothesMatch) delivered.warmClothes = Number(clothesMatch[1]);

  return { hasDeliveryVerb: true, delivered };
}

function extractCounts(text, hasDeliveryVerb) {
  const lower = text.toLowerCase();

  // If partial delivery, try to inspect the "remaining" clause after "abhi" / "bache" / "aur"
  let searchText = lower;
  if (hasDeliveryVerb) {
    const remainingClause = lower.match(/(?:abhi|aur|bache|remaining|still)[\s\S]*$/i);
    if (remainingClause) {
      searchText = remainingClause[0];
    } else {
      return { countMin: null, countMax: null };
    }
  }

  // Explicit range like "5-6" or "3 to 4"
  const rangeMatch = searchText.match(/\b(\d{1,2})\s*(?:-|to|se)\s*(\d{1,2})\b/);
  if (rangeMatch) {
    return { countMin: Number(rangeMatch[1]), countMax: Number(rangeMatch[2]) };
  }

  // "lagbhag 8" / "around 8" -> 7..9
  const approxMatch = searchText.match(/(?:lagbhag|approx|around|about|करीब|लगभग)\s*(\d{1,2})\b/);
  if (approxMatch) {
    const n = Number(approxMatch[1]);
    return { countMin: Math.max(1, n - 1), countMax: n + 1 };
  }

  // Direct number before people/group words or "aur kambal"
  const peopleMatch = searchText.match(
    /\b(\d{1,2})\s*(?:log|people|persons?|ladke|bacche|bachche|buzurg|bujurg|aurat|mahila|aur\s*kambal|aur\s*log|लोग|बुजुर्ग|बच्चे|महिला)/i
  );
  if (peopleMatch) {
    const n = Number(peopleMatch[1]);
    return { countMin: n, countMax: n };
  }

  // Word numbers before people words
  for (const [word, num] of WORD_NUMBERS.entries()) {
    const re = new RegExp(`(?:^|\\s)${word}\\s+(?:log|people|buzurg|ladke|bacche|bachche|लोग|बुजुर्ग|बच्चे)`, "i");
    if (re.test(searchText)) {
      return { countMin: num, countMax: num };
    }
  }

  // "ek parivar" / "ek family" -> 3-5
  if (/(?:ek\s*(?:parivar|family)|एक\s*परिवार|a\s*family)/i.test(searchText)) {
    return { countMin: 3, countMax: 5 };
  }

  // "kuch log" / "thode log" without number -> preserve null
  return { countMin: null, countMax: null };
}

function extractGroups(text) {
  const lower = text.toLowerCase();
  const groups = [];
  if (/(?:bachch|bacch|kid|child|baby|chhota|बच्च)/i.test(lower)) groups.push("children");
  if (/(?:buzurg|bujurg|elderly|old\s*(?:man|woman|people)|dada|dadi|बुजुर्ग|वृद्ध)/i.test(lower)) {
    groups.push("elderly");
  }
  if (/(?:aurat|mahila|woman|women|lady|ladies|महिला|औरत)/i.test(lower)) groups.push("women");
  if (/(?:viklang|divyang|disabled|handicap|wheelchair|दिव्यांग)/i.test(lower)) groups.push("disabled");
  return groups;
}

function extractNeeds(text) {
  const lower = text.toLowerCase();
  const needs = [];
  if (/(?:kambal|blanket|razai|quilt|कंबल|रजाई|ब्लैंकेट)/i.test(lower)) needs.push("blankets");
  if (/(?:khana|food|meal|roti|bhojan|chai|hungry|bhook|खाना|भोजन|चाय)/i.test(lower)) needs.push("food");
  if (/(?:garam\s*kapd|warm\s*cloth|sweater|jacket|shawl|garam\s*cap|गरम\s*कपड़|स्वेटर)/i.test(lower)) {
    needs.push("warm clothes");
  }
  if (/(?:medical|dawai|medicine|doctor|tabiyat|tabeeyat|bimar|beemar|fever|hospital|तबीयत|दवाई|बीमार)/i.test(lower)) {
    needs.push("medical");
  }
  // Shivering in cold implies blankets if none mentioned
  if (needs.length === 0 && /(?:kaamp|kamp|shiver|thand\s*bahut|ठंड\s*बहुत|sardi\s*mein)/i.test(lower)) {
    needs.push("blankets");
  }
  return needs;
}

function extractLandmarkHint(text) {
  const cleaned = text.trim();
  const patterns = [
    /([A-Za-z0-9\s]{3,40}?(?:flyover|station|bus stand|square|mandir|temple|hospital|gate\s*\d*|pillar\s*\d*|underpass|footover|corner|road)[^,.।]{0,30})/i,
    /([\u0900-\u097F0-9\s]{4,45}(?:फ्लाईओवर|स्टेशन|गेट\s*\d*|चौराहा|मंदिर|अस्पताल|स्टैंड)[^\u0964,.]{0,25})/,
  ];
  for (const re of patterns) {
    const m = cleaned.match(re);
    if (m) return m[1].trim();
  }
  return null;
}

export function parseHinglishLocally(transcript, nearbyPins = []) {
  const normalized = normalizeText(transcript);
  const lower = normalized.toLowerCase();

  const { hasDeliveryVerb, delivered } = extractDeliveredItems(normalized);
  const { countMin, countMax } = extractCounts(normalized, hasDeliveryVerb);
  const groups = extractGroups(normalized);
  const needs = extractNeeds(normalized);
  const landmarkHint = extractLandmarkHint(normalized);

  const isSpotEmpty =
    /(?:ab\s*koi\s*nahi|koi\s*nahi\s*hai|jagah\s*khali|rain\s*basera\s*chale|shelter\s*chale|chale\s*gaye|nobody\s*(?:is\s*)?here|spot\s*empty|कोई\s*नहीं\s*है|खाली\s*है)/i.test(
      lower
    );

  const isConfirmPhrase =
    /(?:abhi\s*bhi|still\s*here|same\s*spot|haan\b|confirm|wahi\s*par|yahin\s*hain|ho\s*gaye|अभी\s*भी|वहीं\s*हैं)/i.test(
      lower
    );

  const nearestPin = Array.isArray(nearbyPins) && nearbyPins.length > 0 ? nearbyPins[0] : null;

  let action = "new_pin";
  let matchedPinId = null;
  let matchReason = null;

  if (nearestPin && isSpotEmpty) {
    action = "spot_empty";
    matchedPinId = nearestPin.pinId;
    matchReason = `Within ${nearestPin.distanceMeters}m of ${nearestPin.areaName} and reports spot is now empty.`;
  } else if (nearestPin && hasDeliveryVerb) {
    action = "partial_delivery";
    matchedPinId = nearestPin.pinId;
    matchReason = `Within ${nearestPin.distanceMeters}m of ${nearestPin.areaName} and logs delivered items.`;
  } else if (nearestPin && isConfirmPhrase) {
    action = "confirm_update";
    matchedPinId = nearestPin.pinId;
    matchReason = `Within ${nearestPin.distanceMeters}m of ${nearestPin.areaName} and confirms/updates the existing spot.`;
  }

  let urgency = "medium";
  if (
    groups.includes("children") ||
    groups.includes("elderly") ||
    needs.includes("medical") ||
    /(?:kaamp|shiver|urgent|bahut\s*thand|ठंड\s*बहुत|kambal\s*nahi)/i.test(lower)
  ) {
    urgency = "high";
  } else if (countMin === null && needs.length === 0) {
    urgency = "medium";
  }

  return validateAiPayload(
    {
      action,
      matchedPinId,
      matchReason,
      countMin,
      countMax,
      delivered,
      groups,
      needs,
      urgency,
      landmarkHint,
    },
    nearbyPins
  );
}
