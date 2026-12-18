# Product & UX Specification — Awaaz Se Zaroorat

## 1. Core Problem & Design Principles

On cold winter nights, volunteers and small NGOs coordinate blanket and food runs over WhatsApp. Reports are vague, duplicated, and quickly go stale—causing some spots to get visited three times while others receive nothing.

### Design Principles
1. **10-Second Field Ergonomics:** Volunteers are outdoors at night, often wearing gloves or riding in a vehicle. Large tap targets, dark low-glare UI, voice-first capture, zero long forms.
2. **Honesty Over Fake Precision:** Keep ranges (`4–6`), show confidence clearly, and distinguish *Verified Tonight* from older unverified reports.
3. **Never Block on AI or Latency:** Voice processing runs asynchronously; if AI parsing fails or Transcribe mishears Hinglish, the volunteer can always read/edit the transcript or tap quick chips manually.
4. **Dignity & Privacy First:** The people sleeping outside never use the app, are never photographed, and are never named.

---

## 2. User Roles & Access

| Role | Access |
|---|---|
| **Volunteer** (logged-in / invite-code verified) | View pins, record/import voice notes, confirm spots, claim pins or runs, log partial deliveries, mark served |
| **Coordinator / NGO Lead** (same app, optional badge) | Same capabilities + imports forwarded WhatsApp voice notes from community groups |
| **Unauthenticated public** | Cannot view any pin coordinates or reports |

---

## 3. Pin Lifecycle & States

```mermaid
stateDiagram-v2
    [*] --> processing : Voice note uploaded (fire-and-forget)
    processing --> open : Reviewed & saved (new_pin)
    open --> open : Confirmed (confidence rises) / Partial delivery (needs decremented)
    open --> claimed : Volunteer claims (30/60/90 min ETA)
    claimed --> open : ETA expires automatically (Ghost-Claim Guard) OR Unclaimed
    claimed --> open : Partial delivery logged (remaining need > 0)
    claimed --> served : Marked Served (turns green + timestamp)
    open --> cleared : Spot reported empty / people moved
    served --> [*]
    cleared --> [*]
```

### Visual Colour System (Dark Night-Mode Map)
| State | Pin Colour / Treatment | Meaning |
|---|---|---|
| **High-Urgency Open (Tonight)** | Warm Coral-Red (`#F97316` / `#EF4444`) with subtle pulse | Active tonight, high priority (children/elderly or very cold) |
| **Standard Open (Tonight)** | Warm Amber (`#F59E0B`) | Verified/reported tonight, needs help |
| **Partially Helped** | Half-filled Amber/Teal ring (`#14B8A6` + `#F59E0B`) | Some blankets/food delivered, remaining people still need help |
| **Stale / Low Confidence (< 0.35)** | Translucent Slate (`#94A3B8`, 45% opacity) | Older or unconfirmed; needs re-verification |
| **Claimed (Active ETA)** | Electric Blue (`#3B82F6`) with countdown badge (`42m left`) | Volunteer is actively on the way |
| **Served** | Soft Emerald Green (`#22C55E`) | Fulfilled tonight (shows served timestamp) |
| **Cleared / Moved** | Hidden by default (toggleable in filters) | Reported empty |

---

## 4. Detailed User Flows

### Flow 1: Fire-and-Forget Voice Report (Live Mic or WhatsApp Import)
1. Volunteer taps the prominent bottom CTA **`Record / Import Voice`** (or taps directly on the map to adjust location).
2. Location defaults to current GPS (or tap-to-place pin on the Indore map).
3. Volunteer either:
   - Holds/taps **Record** (~10 seconds in Hindi, Hinglish, or English), **or**
   - Taps **Import WhatsApp Audio** and selects a forwarded `.ogg` / `.opus` / `.mp3` / `.m4a` voice note.
4. App immediately requests a presigned S3 upload URL, uploads audio, and creates a lightweight **Processing Draft** card so the volunteer doesn't have to stand at the roadside waiting.
5. Once Transcribe + Bedrock return:
   - **If `action === "new_pin"`:** Opens a clean **Review Card** pre-filled with:
     - Editable Transcript (Hindi/Hinglish)
     - Count Range (`countMin` – `countMax`) with `- / +` steppers
     - Group Chips (`Children`, `Elderly`, `Women`, `Disabled`)
     - Need Chips (`Blankets`, `Food`, `Warm Clothes`, `Medical`)
     - Urgency (`Low`, `Medium`, `High`)
     - Short Landmark Cue (e.g., *"Flyover pillar 12 ke paas"*, never personal names)
   - **If an existing open pin is within 100 m** (even for `new_pin`): Shows a clear banner: *"Possible duplicate: Rajwada Flyover (65 m away). Merge as confirmation instead?"*
   - **If `action === "confirm_update" | "partial_delivery" | "spot_empty"`:** Shows the **Matched Nearby Pin** side-by-side with the proposed update (e.g., *"Log 3 blankets delivered at Indore Junction Gate 1 — 2–3 still needed?"*) and a one-tap **Apply Update** button (or **Save as New Pin Instead** override).

### Flow 2: Confirm a Pin
- Passing volunteer taps a pin → taps **Confirm Still Here** (optional quick headcount tweak).
- Adds volunteer ID + timestamp to `confirmations[]`.
- Immediately raises confidence score and resets freshness to **Verified Tonight**.

### Flow 3: Time-Boxed Claim (Anti-Ghost-Claim)
- Volunteer opens an `open` or `partial` pin → taps **Claim**.
- Picks ETA window: **`30 min`**, **`60 min` (default)**, or **`90 min`**.
- Pin turns blue with `Claimed by <Volunteer First Name> · expires in 58m`.
- If the volunteer reaches the ETA without marking Served or extending by +30 min, the pin **automatically reverts to `open`** on the next read so no spot is stranded overnight.

### Flow 4: Partial Fulfillment vs. Served
- On a claimed (or open) pin, the volunteer has two clear completion actions:
  1. **Mark Served (All Helped):** Pin turns green, sets `servedAt`, records volunteer ID.
  2. **Partially Helped:** Quick stepper (`Blankets given: 2`, `Food packets given: 0`, optional note).
     - Logs an entry in `deliveries[]`.
     - Subtracts delivered count from `countMin` / `countMax` (floored at `1` if still open, or prompts *Mark Served?* if remaining reaches `0`).
     - Releases the claim so another volunteer can cover the remaining people.

### Flow 5: "My Trunk Tonight" — Smart Night-Run Planner
1. Volunteer taps **`My Trunk Tonight`** in the bottom bar / top action pill.
2. Enters what they have right now:
   - **Blankets:** e.g., `8`
   - **Food packets:** e.g., `6`
   - **Warm clothes:** e.g., `0`
   - **Time available:** `30 / 45 / 60 / 90 min`
   - **Start location:** Current GPS or chosen Indore area (e.g., *Vijay Nagar*).
3. Taps **`Plan My Run`**.
4. App calls `POST /planner/run` and displays:
   - An ordered **2–3 stop micro-route** drawn on the map with numbered markers (`1 → 2 → 3`) and a glowing route line.
   - Per-stop breakdown: area name, people range, what from your trunk to drop here, why it was prioritized (e.g., *"Children present · 8°C tonight · Verified 25m ago"*), and estimated drive time.
   - Total impact summary (e.g., *"Covers ~7–9 people · Uses 7/8 blankets · Est. 38 min"*).
5. One-tap **`Claim Entire Run`**:
   - Atomically claims all selected stops with **staggered ETAs** (e.g., Stop 1: 45 min, Stop 2: 75 min, Stop 3: 105 min) so later stops don't expire while the volunteer is at Stop 1.

---

## 5. Edge Cases & Graceful Fallbacks

| Scenario | App Behavior |
|---|---|
| Bedrock returns malformed JSON or times out | Lambda returns `{ fallback: true, transcript, suggested: emptyDefaults }`; UI displays transcript + manual chip picker so saving is never blocked |
| Noisy Hinglish audio transcribes poorly | Transcript is always editable in the Review Card; volunteer fixes numbers/needs in 2 taps |
| GPS permission denied in browser | Centers cleanly on Indore (`22.7196, 75.8577`) and prompts *"Tap map to drop pin"* |
| Volunteer uploads a long WhatsApp audio (>30s) | Frontend warns if >45s (suggests keeping clips short for speed) and caps file size at 5 MB |
| Two volunteers claim the same pin simultaneously | DynamoDB conditional update (`status = open` OR `claimExpiresAt < now`) prevents double-claim race conditions; second volunteer sees *"Just claimed by Riya"* |
| Volunteer closes app mid-run | Claims auto-expire after ETA; spot safely re-opens for other volunteers |

---

## 6. Privacy & Ethics Checklist

- **No photos:** Upload endpoint strictly accepts audio MIME types only (`audio/webm`, `audio/ogg`, `audio/mpeg`, `audio/mp4`, `audio/wav`).
- **No PII of unhoused individuals:** Bedrock prompt explicitly forbids extracting names, ages of individuals, or facial descriptions; UI has no "Name" field for beneficiaries.
- **Area-level display option:** Pin cards show area/landmark descriptions (e.g., *"Near Sarwate Bus Stand Flyover"*); exact street cue stays inside volunteer-authenticated views.
- **Volunteer gating:** Invite-code login (local/demo) backed by **Amazon Cognito** in production AWS deployment.
