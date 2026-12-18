# Awaaz Se Zaroorat

> **Volunteers don't lack blankets, they lack a reliable picture of tonight — so we turn a 10-second voice note into one.**

Built for **Winter Hacks** (Bharat Builds Tour, WeMakeDevs × AWS Builder Center), **December 17–20, 2026**.  
Pilot / Demo City: **Indore, Madhya Pradesh**.

---

## Finalized Scope (Winning Combo)

We are building a focused, high-impact night-relief coordination app designed around how Indian winter-relief volunteers actually operate:

1. **Voice-First Reporting + WhatsApp Audio Bridge**
   - Record a ~10-second Hindi/Hinglish voice note directly in the browser (`MediaRecorder`) **or** upload a forwarded WhatsApp voice note (`.ogg`, `.opus`, `.mp3`, `.m4a`).
   - Fire-and-forget UX: GPS locks automatically, the report queues immediately with a *"Processing…"* card, and volunteers can review/edit once extracted.
2. **Context-Aware AI Voice Updates (State Machine, Not Just Form-Filling)**
   - Before invoking **Amazon Bedrock**, Lambda fetches open pins within **300 m** and passes them as context alongside the **Amazon Transcribe** transcript.
   - One voice note can automatically propose:
     - `new_pin` — new spot spotted
     - `confirm_update` — confirms/updates an existing nearby pin
     - `partial_delivery` — logs blankets/food delivered and decrements remaining need
     - `spot_empty` — flags that people have moved / shifted to a shelter
   - Always reviewed by the volunteer before saving, with full manual fallback if AI parsing fails.
3. **Real-World Relief Mechanics**
   - **Ranges, not fake numbers:** `"kuch 5-6 log"` stays `countMin: 5, countMax: 6`.
   - **Tonight-Aware Confidence Decay:** Calculated on read (no cron jobs needed); highlights *"Verified Tonight"* vs. fading older pins, boosted by tonight's cold-night severity.
   - **Time-Boxed Claims (Zero Ghost Claims):** Volunteers pick a 30 / 60 / 90 min ETA when claiming. Uncompleted claims auto-expire back to `open` at read time.
   - **Partial Fulfillment:** Volunteers can deliver what they have left (e.g., 2 of ~5 blankets) without prematurely marking a spot fully served.
   - **100 m Duplicate Guard:** Prompts *"Same spot as this pin?"* to merge as a confirmation instead of creating duplicates.
4. **"My Trunk Tonight" — Smart Night-Run Planner**
   - Volunteer enters what is in their trunk right now (e.g., `8 blankets`, `10 food packets`, `45 minutes`) and their starting point.
   - The app ranks open pins by **cold-night urgency × confidence × inventory match × proximity**, draws an optimal **2–3 stop micro-route**, and provides one-tap **"Claim Entire Run"** with staggered ETA expiries.
5. **Privacy-by-Design**
   - Zero photos and zero names/identifying details of people sleeping outside — only counts, vulnerable groups, and needs.
   - Volunteer-only access (invite code in local/MVP mode, Amazon Cognito in AWS deployment).

---

## Documentation Index

| Document | Audience | Contents |
|---|---|---|
| [Product & UX Specification](docs/PRODUCT_SPEC.md) | Whole team | Finalized user flows, pin lifecycle, edge cases, privacy rules, and UI design guidelines |
| [Architecture, Data Model & API](docs/ARCHITECTURE_AND_API.md) | Backend & Frontend | AWS Serverless architecture (SAM), Local Dev parity mode, DynamoDB schema, formulas, routing algorithm, and REST API contract |
| [AI Prompts & Voice Pipeline](docs/AI_PROMPTS_AND_VOICE_FLOW.md) | Backend / AI | Amazon Transcribe Hinglish setup, Context-Aware Bedrock prompt, JSON validator/fallback rules, and 10 Indore Hinglish test cases |
| [AWS Deployment Guide](docs/AWS_DEPLOY_GUIDE.md) | Backend / DevOps | Step-by-step AWS CLI, SAM deploy, Bedrock enablement, DynamoDB seeding, and AWS Amplify hosting |

---

## Architecture Snapshot

- **Frontend:** React + Vite + Tailwind CSS + Leaflet (dark night-mode map tiles, mobile-first glove-friendly UI), deployable to **AWS Amplify**.
- **Backend (AWS Serverless):** **AWS SAM** deploying **API Gateway + Lambda + S3 (presigned audio uploads) + Amazon Transcribe + Amazon Bedrock + DynamoDB + Cognito**.
- **Local Dev Mode:** Runs the exact same domain logic (`confidence`, `claim expiry`, `haversine`, `My Trunk Tonight planner`, and `Hinglish parser`) locally against a pre-seeded Indore store so frontend and demo flows work immediately before/alongside AWS deployment.

---

## Quick Start (Local Dev Mode — Zero AWS Setup Needed)

**1. Start the local backend** (pre-seeded with 11 realistic Indore winter-night pins):
```powershell
cd backend
npm run dev
# API running on http://localhost:4000  |  Invite code: INDORE2026
```

**2. Run domain unit tests:**
```powershell
cd backend
npm test
```

**3. Start the frontend** (proxies `/api` to `http://localhost:4000` automatically):
```powershell
cd frontend
npm install
npm run dev
# Open http://localhost:5173
```

---

## Deploying to AWS (SAM + Amplify)

```powershell
cd backend
npm install
sam build
sam deploy --guided
# Copy Output `ApiBaseUrl` into frontend/.env.production as VITE_API_BASE_URL
# Connect `frontend/` in AWS Amplify Hosting (build command: npm run build, output dir: dist)
```

