# AI Pipeline, Prompts & Voice Test Suite

## 1. Speech-to-Text: Amazon Transcribe Configuration (Hindi / Hinglish)

Volunteers in Indore naturally mix Hindi and English (*"Vijay Nagar square ke flyover ke neeche 4-5 log hain, blankets aur khana chahiye"*).

### Recommended Transcribe Settings
- **Primary mode:** `IdentifyMultipleLanguages: true` with `LanguageOptions: ["hi-IN", "en-IN"]` (best for mixed Hinglish clips).
- **Fallback / fast-test mode:** `LanguageCode: "hi-IN"` (outputs Devanagari script even for English loanwords like `"फ्लाईओवर"` and `"ब्लैंकेट"`, which Amazon Bedrock understands seamlessly).
- **Audio formats supported:** `.webm` (browser `MediaRecorder`), `.ogg` / `.opus` (WhatsApp voice notes!), `.mp3`, `.mp4`/`.m4a`, `.wav`.
- **Day-1 calibration check:** Record 3 noisy clips (traffic/wind) in Indore Hinglish and compare `hi-IN` vs `IdentifyMultipleLanguages` accuracy & latency before locking the default env var (`TRANSCRIBE_MODE`).

---

## 2. Context-Aware Extraction: Amazon Bedrock Prompt

### Recommended Model
- **Primary:** `anthropic.claude-3-5-haiku-20241022-v1:0` or `amazon.nova-lite-v1:0` (via **Bedrock Converse API** — fast <1.5s latency, low cost, strong Hindi/Devanagari/Hinglish reasoning).
- Configurable via `BEDROCK_MODEL_ID` environment variable so we can switch without code changes if a region has specific model availability (e.g., `ap-south-1` Mumbai).

### System Prompt
```text
You are a structured-data extractor for "Awaaz Se Zaroorat", a winter-night volunteer relief coordination app in India.

Volunteers record short 10-second voice notes in Hindi, Devanagari, Hinglish, or English about people sleeping outdoors on cold nights.

You are given:
1. The voice note transcript.
2. A list of existing open/partial pins within 300 meters (may be empty).

Your job is to classify the volunteer's intent into ONE action and extract structured fields.

Return ONLY valid JSON matching this exact schema — no markdown fences, no commentary:
{
  "action": "new_pin" | "confirm_update" | "partial_delivery" | "spot_empty",
  "matchedPinId": string or null,
  "matchReason": string or null,
  "countMin": integer or null,
  "countMax": integer or null,
  "delivered": {
    "blankets": integer,
    "food": integer,
    "warmClothes": integer
  },
  "groups": array of strings strictly from ["children", "elderly", "women", "disabled"],
  "needs": array of strings strictly from ["blankets", "food", "warm clothes", "medical"],
  "urgency": "low" | "medium" | "high",
  "landmarkHint": string or null
}

Strict Rules:
1. Script flexibility: Handle Devanagari ("कंबल", "बच्चे", "फ्लाईओवर"), Romanized Hinglish ("kambal", "bachche", "bujurg"), and English identically.
2. Preserve vague ranges:
   - "kuch 5-6 log" -> countMin: 5, countMax: 6
   - "lagbhag 4 log" -> countMin: 3, countMax: 5
   - "ek parivar" -> countMin: 3, countMax: 5
   - "kuch log" / "thode log" with no number -> countMin: null, countMax: null
3. Context-aware action selection (ONLY pick matchedPinId from the provided nearbyPins list):
   - Use "partial_delivery" if the speaker says they gave/delivered some items (e.g. "2 kambal de diye", "khana baant diya") and people/needs still remain or it matches a nearby pin. Put delivered counts in "delivered", and remaining people in countMin/countMax if mentioned.
   - Use "spot_empty" if the speaker says nobody is there anymore ("ab koi nahi hai", "shelter chale gaye", "jagah khali hai") matching a nearby pin.
   - Use "confirm_update" if the speaker is confirming or updating headcount/needs of an existing nearby pin ("haan abhi bhi yahin hain", "same spot pe ab 7 log ho gaye").
   - Otherwise use "new_pin" with matchedPinId: null.
4. Urgency heuristic:
   - "high" if children, elderly, medical need, severe shivering/no blankets, or explicit urgency.
   - "medium" for standard blanket/food need without explicit vulnerable groups.
   - "low" for minor or uncertain check-ins.
5. Privacy (CRITICAL): NEVER output names of individuals, phone numbers, or personal identifying details in landmarkHint or any field. Keep landmarkHint strictly to public places/structures (e.g. "Flyover ke neeche, pillar 12 ke paas").
6. If a field is not mentioned, use null (counts/landmark), 0 (delivered items), or [] (arrays).
```

### User Prompt Template
```text
Nearby open pins within 300m:
{{nearbyPinsJson}}

Voice note transcript:
"""
{{transcript}}
"""
```

---

## 3. Lambda Validation & Never-Block Fallback

Every Bedrock response goes through a strict validator (`validateAiPayload`) in Lambda:
1. Strip accidental markdown fences (` ```json ... ``` `) if present and `JSON.parse`.
2. Verify `action` is in `["new_pin", "confirm_update", "partial_delivery", "spot_empty"]`.
3. Verify `matchedPinId` actually exists in the passed `nearbyPins` array; if not, downgrade `action` to `"new_pin"` and set `matchedPinId = null`.
4. Clamp `countMin`/`countMax` to `0..100` and ensure `countMin <= countMax`.
5. Whitelist `groups` and `needs` against allowed enums.
6. Scrub any accidental phone numbers (`/\b\d{10}\b/g`) from `landmarkHint`.
7. **On any parse error or Bedrock timeout:** Return:
   ```json
   {
     "fallback": true,
     "action": "new_pin",
     "matchedPinId": null,
     "countMin": null,
     "countMax": null,
     "delivered": { "blankets": 0, "food": 0, "warmClothes": 0 },
     "groups": [],
     "needs": [],
     "urgency": "medium",
     "landmarkHint": null
   }
   ```
   The frontend opens the Review Card with the raw transcript visible and lets the volunteer tap chips to save in under 5 seconds.

---

## 4. Indore Hindi/Hinglish Test Voice Suite (10 Cases)

Use these 10 test transcripts to verify both real Bedrock and the local parser:

| # | Transcript (Hindi / Hinglish / Devanagari) | Nearby Pin? | Expected `action` | Key Extracted Fields |
|---|---|---|---|---|
| 1 | `"Rajwada flyover ke neeche kuch 5-6 log hain, do bachche bhi hain, kambal nahi hai unke paas."` | None | `new_pin` | `count: 5–6`, `groups: ["children"]`, `needs: ["blankets"]`, `urgency: "high"` |
| 2 | `"इंदौर रेलवे स्टेशन गेट 1 के बाहर 3 बुजुर्ग बैठे हैं, ठंड बहुत है, कंबल और गरम कपड़े चाहिए।"` | None | `new_pin` | `count: 3–3`, `groups: ["elderly"]`, `needs: ["blankets", "warm clothes"]`, `urgency: "high"` |
| 3 | `"Haan Sarwate bus stand ke bahar abhi bhi log hain, ab lagbhag 8 log ho gaye, khana bhi chahiye."` | `pin_ind_03` (70 m) | `confirm_update` | `matchedPinId: "pin_ind_03"`, `count: 7–9`, `needs: ["food"]` |
| 4 | `"Bhawarkua square wale spot pe 2 kambal de diye, abhi 3-4 log aur bache hain jinko kambal chahiye."` | `pin_ind_05` (45 m) | `partial_delivery` | `matchedPinId: "pin_ind_05"`, `delivered.blankets: 2`, `count: 3–4`, `needs: ["blankets"]` |
| 5 | `"Palasia flyover ke neeche ab koi nahi hai, sab rain basera chale gaye."` | `pin_ind_06` (90 m) | `spot_empty` | `matchedPinId: "pin_ind_06"` |
| 6 | `"MY Hospital ke gate ke paas thode log sardi mein kaamp rahe hain, ek buzurg ki tabiyat kharab lag rahi hai."` | None | `new_pin` | `count: null–null`, `groups: ["elderly"]`, `needs: ["medical", "blankets"]`, `urgency: "high"` |
| 7 | `"Vijay Nagar square metro pillar ke paas ek family hai, aurat aur chhota bachcha, khana chahiye."` | None | `new_pin` | `count: 3–5`, `groups: ["women", "children"]`, `needs: ["food"]`, `urgency: "high"` |
| 8 | `"LIG square ke corner pe 2 ladke baithe hain, sirf garam chai ya khana mil jaye."` | None | `new_pin` | `count: 2–2`, `groups: []`, `needs: ["food"]`, `urgency: "medium"` |
| 9 | `"Geeta Bhawan mandir ke bahar 4 packets khana aur 3 kambal baant diye, abhi 1 aur kambal chahiye."` | `pin_ind_08` (60 m) | `partial_delivery` | `matchedPinId: "pin_ind_08"`, `delivered: {blankets: 3, food: 4}`, `count: 1–1` |
| 10 | *(Noisy / garbled)* `"uhh traffic... flyover... kuch log hain shayad..."` | None | `new_pin` | `count: null–null`, `needs: []`, `urgency: "medium"` (graceful review!) |
