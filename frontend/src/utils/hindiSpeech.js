/**
 * Hands-free Hindi / Hinglish voice readback using browser Web Speech API.
 * Lets volunteers listen to pin details while walking or riding on winter nights.
 */

const GROUP_HI = {
  children: "bachche",
  elderly: "buzurg",
  women: "mahilayein",
  disabled: "divyang log",
};

const NEED_HI = {
  blankets: "kambal",
  food: "khana",
  "warm clothes": "garam kapde",
  medical: "medical madad",
};

function buildNaturalHindiText(item, prefix = "") {
  const parts = [];
  if (prefix) parts.push(prefix);
  parts.push(item.areaName || "Indore relief spot");

  if (item.landmarkHint) {
    parts.push(item.landmarkHint);
  }

  if (item.countMin != null && item.countMax != null) {
    if (item.countMin === item.countMax) {
      parts.push(`Yahan lagbhag ${item.countMin} log hain.`);
    } else {
      parts.push(`Yahan lagbhag ${item.countMin} se ${item.countMax} log hain.`);
    }
  } else {
    parts.push("Yahan kuch log madad ke intezaar mein hain.");
  }

  if (item.groups?.length) {
    const g = item.groups.map((x) => GROUP_HI[x] || x).join(" aur ");
    parts.push(`Inmein ${g} shaamil hain.`);
  }

  if (item.needs?.length) {
    const n = item.needs.map((x) => NEED_HI[x] || x).join(" aur ");
    parts.push(`Zaroorat hai: ${n}.`);
  }

  if (item.dropItems) {
    const drops = [];
    if (item.dropItems.blankets) drops.push(`${item.dropItems.blankets} kambal`);
    if (item.dropItems.food) drops.push(`${item.dropItems.food} food packets`);
    if (item.dropItems.warmClothes) drops.push(`${item.dropItems.warmClothes} garam kapde`);
    if (drops.length) parts.push(`Apni gaadi se ${drops.join(" aur ")} dene hain.`);
  }

  return parts.join(" ");
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakRawHindiText(text, { onEnd } = {}) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    if (onEnd) onEnd();
    return false;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(String(text || ""));
  const voices = window.speechSynthesis.getVoices();
  const preferredVoice =
    voices.find((v) => v.lang?.toLowerCase().startsWith("hi")) ||
    voices.find((v) => v.lang?.toLowerCase() === "en-in") ||
    null;
  if (preferredVoice) {
    utterance.voice = preferredVoice;
    utterance.lang = preferredVoice.lang;
  } else {
    utterance.lang = "hi-IN";
  }
  utterance.rate = 0.96;
  utterance.onend = () => onEnd && onEnd();
  utterance.onerror = () => onEnd && onEnd();
  window.speechSynthesis.speak(utterance);
  return true;
}

export function speakHindiSummary(item, { prefix = "", onEnd } = {}) {
  return speakRawHindiText(buildNaturalHindiText(item, prefix), { onEnd });
}
