<div align="center">

<img src="frontend/public/logo.svg" alt="Awaaz Se Zaroorat Logo" width="76" height="76" />

# Awaaz Se Zaroorat

**Turning a 10-second Hindi/Hinglish voice note into a trusted, shared picture of where winter-night help is needed.**

Built for **Winter Hacks 2026** *(Bharat Builds Tour — WeMakeDevs × AWS Builder Center)* · Pilot City: **Indore, Madhya Pradesh**

[![Live on AWS Amplify](https://img.shields.io/badge/Live_Demo-AWS_Amplify-E89143?style=flat-square&logo=amazonaws&logoColor=white)](https://main.dxq2if3hjy5ls.amplifyapp.com/)
[![AWS Region](https://img.shields.io/badge/AWS_Region-ap--south--1_(Mumbai)-232F3E?style=flat-square&logo=amazonaws&logoColor=white)](docs/AWS_DEPLOY_GUIDE.md)
[![Unit Tests](https://img.shields.io/badge/Core_Tests-10%2F10_Passing-3FB979?style=flat-square)](backend/test/core.test.mjs)
[![License: MIT](https://img.shields.io/badge/License-MIT-64748B?style=flat-square)](LICENSE)

[**Live App**](https://main.dxq2if3hjy5ls.amplifyapp.com/) · [**Architecture & API**](docs/ARCHITECTURE_AND_API.md) · [**AI Prompts & Voice Flow**](docs/AI_PROMPTS_AND_VOICE_FLOW.md) · [**AWS Deploy Guide**](docs/AWS_DEPLOY_GUIDE.md)

</div>

---

> *"Volunteers don't lack blankets — they lack a reliable picture of tonight, so we turn a 10-second voice note into one."*

### Try the Live Deployment
- **URL:** https://main.dxq2if3hjy5ls.amplifyapp.com/
- **Volunteer Circle Invite Code:** `INDORE2026` *(register with your name, or sign in under Returning Volunteer with `priya@indorerelief.example`)*
- **Note:** All map locations, counts, and volunteer profiles shown in the demo are **staged for Indore** to protect the privacy of real unhoused individuals.

---

## The Problem

On cold winter nights, volunteers and small relief groups try to distribute blankets and hot meals to people sleeping outdoors. Coordination happens over scattered WhatsApp messages and memory—making reports **vague** (*"flyover ke neeche kuch 5–6 log hain"*), **duplicated** (two groups visit the same bridge), or **stale** (nobody knows who went yesterday). As a result, one spot gets visited three times while another receives nothing.

| WhatsApp Group | Awaaz Se Zaroorat |
|---|---|
| Voice notes scroll away and get buried | Every 10s voice note becomes a structured, reviewable map pin |
| Vague numbers stay vague or get guessed | Ranges (`4–6`), vulnerable groups, and needs stay explicit |
| Duplicate tips pile up across chats | 300 m AI context window + 100 m haversine merge check |
| Old reports look identical to tonight's | Read-time confidence rises on confirmation and fades with age |
| Nobody knows who is heading where | Atomic time-boxed claims prevent both double trips and ghost claims |

---

## Key Capabilities

### 1. Voice-First Capture + WhatsApp Audio Bridge
- Record a ~10-second Hindi, Hinglish, or English voice note directly in the browser (`MediaRecorder`) **or** import a forwarded WhatsApp audio file (`.ogg`, `.opus`, `.mp3`, `.m4a`, `.wav`).
- **Fire-and-forget UX:** Audio uploads directly to Amazon S3 via short-lived presigned PUT URLs while volunteers keep moving; the Review Card opens automatically once transcription & extraction finish.

### 2. Context-Aware AI State Machine (Amazon Transcribe + Amazon Bedrock)
- Rather than treating AI as a single-shot form filler, Lambda queries active open/partial pins within **300 meters** and passes them as context to **Amazon Bedrock (`apac.amazon.nova-lite-v1:0`)**.
- A single spoken update classifies into one of four live state transitions:
  - `new_pin` — creates a new spot (with a 100 m duplicate merge guard)
  - `confirm_update` — verifies & updates headcount/needs on a matched nearby pin
  - `partial_delivery` — logs blankets/food delivered and decrements remaining need
  - `spot_empty` — marks a spot cleared when people have moved to a shelter
- **Never-block resilience:** Strict server-side JSON validation and PII scrubbing fall back gracefully to manual chip editing if audio is noisy or AI parsing fails.

### 3. Field-Tested Relief Coordination Mechanics
- **Time-Boxed Claims (Zero Ghost Claims):** Volunteers choose a `30 / 60 / 90 min` ETA. DynamoDB conditional writes prevent race-condition double claims, and uncompleted claims automatically revert to `open` at read time.
- **Partial Fulfillment:** Volunteers carrying only 2 spare blankets can log a partial drop without falsely closing a spot that still needs help.
- **Cold-Night Priority & Live Weather:** Pulls live Indore temperature via Open-Meteo (with an interactive `4°C Cold Wave` demo toggle) to weight vulnerable spots (children, elderly, medical).
- **Hands-Free Hindi Voice Assistant (`Ask Awaaz`) & Readback (`Suno`):** Volunteers driving at night can speak Hindi/Hinglish queries (*"Sabse urgent spot kahan hai?"*, *"6 kambal hain, route banao"*) answered via **Amazon Bedrock Converse API** with spoken Hindi replies + direct map/route actions, plus a privacy-safe WhatsApp Night Brief.
- **City Coordinator / Superadmin Portal:** Passcode-protected oversight console (`••• → Coordinator Portal`) tracking city-wide KPIs, NGO/campus circle impact, volunteer Dignity Pledge & reliability status, full delivery/claim audit trail (accountability for *Fog of Warmth*), and **1-tap CSV export**.

### 4. "My Trunk Tonight" — Smart Night-Run Planner
- Enter what is currently in your trunk (`blankets`, `food packets`, `warm clothes`), available time, and Indore starting point.
- Computes an optimal **2–3 stop micro-route** maximizing cold-night priority × inventory coverage per minute, renders the route on the map, supports **one-tap `Claim All Stops`** with staggered ETAs, and launches the full multi-stop driving route in **Google Maps**.

### 5. Volunteer Registration & Trust-Driven Seva Recognition
- 15-second registration capturing Volunteer Circle/Campus, Indore Home Zone, Transport Mode (auto-configuring `My Trunk` defaults), and a timestamped **Dignity & Privacy Pledge**.
- **Anti-gaming Seva Score:** Reports earn points *only after peer verification*, confirmations are deduplicated per volunteer, and expired ghost claims reduce reliability.
- **Trust Feedback Loop:** Earned tiers (`New Volunteer` → `Verified Scout` → `Night Guardian`) carry stronger confirmation weight on the live map, unlock 6 field medallions, rank Indore Volunteer Circles, and export a **1-tap PNG Winter Impact Card**.

---

## Privacy & Responsible AI

- **Zero photos & zero personal names:** Photo uploads are rejected at both the UI and S3 presigned-URL layer; Bedrock prompts forbid extracting names or identifying details, and a server-side validator scrubs phone numbers.
- **Server-Side "Fog of Warmth" Privacy:** On `GET /api/pins`, unclaimed spots have `landmarkHint` stripped (`null`) and coordinates shifted deterministically to ~150–210 m area precision on the server—exact landmarks and Google Maps navigation unlock **only when a verified volunteer claims the spot**.
- **24-Hour Ephemeral Audio:** S3 lifecycle rules automatically delete uploaded voice clips after 1 day, and `VoiceJobs` rows expire via DynamoDB TTL.

---

## AWS Serverless Architecture

```mermaid
flowchart LR
    subgraph Client["React + Vite + Leaflet (AWS Amplify)"]
        UI["Night Relief Map + Dispatch Panel"]
        REC["Voice Recorder / WhatsApp Audio"]
    end

    subgraph API["Amazon API Gateway + AWS Lambda (Node 20 ARM64)"]
        H1["ApiFunction (REST + Planner + Seva Engine)"]
        H2["StartTranscribeFunction"]
        H3["ExtractWithBedrockFunction"]
    end

    subgraph AI["Async Voice Intelligence"]
        S3["Amazon S3 (Audio · 24h TTL)"]
        TR["Amazon Transcribe (hi-IN)"]
        EB["Amazon EventBridge"]
        BR["Amazon Bedrock (Converse API)"]
    end

    subgraph Storage["Amazon DynamoDB + Cognito"]
        DB[("Pins · VoiceJobs · Volunteers")]
        COG["Amazon Cognito User Pool"]
    end

    UI <--> H1 <--> DB
    REC -->|1. Presigned PUT| S3
    S3 -->|2. ObjectCreated| H2 -->|3. StartJob| TR
    TR -->|4. COMPLETED| EB --> H3
    H3 <-->|5. 300m Open Pins| DB
    H3 <-->|6. Transcript + Context| BR
    H3 -->|7. Validated Proposal| DB
    COG -.-> H1
```

### Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 6, Tailwind CSS v4, Leaflet + OpenStreetMap, Lucide Icons, HTML5 Canvas (PNG Impact Card), Web Speech & MediaRecorder APIs |
| **AWS Hosting & API** | AWS Amplify, Amazon API Gateway (REST), AWS Lambda (Node.js 20, ARM64), AWS SAM (`backend/template.yaml`) |
| **AWS AI & Events** | Amazon S3 (Presigned PUT + 24h Lifecycle), Amazon Transcribe (`hi-IN`), Amazon EventBridge, Amazon Bedrock Converse API (`apac.amazon.nova-lite-v1:0`) |
| **AWS Data & Auth** | Amazon DynamoDB (`AwaazPins`, `AwaazVoiceJobs`, `AwaazVolunteers` with atomic conditional writes), Amazon Cognito |
| **Testing & Local Parity** | Node.js built-in test runner (`node:test`), zero-dependency local parity server sharing 100% of `backend/src/core/` |

---

## Repository Structure

```text
├── backend/
│   ├── template.yaml                  # AWS SAM Serverless IaC template
│   ├── src/
│   │   ├── core/                      # Shared pure-JS domain engine (AWS + local parity)
│   │   │   ├── confidence.mjs         # Read-time confidence decay, claim expiry, Fog-of-Warmth server privacy
│   │   │   ├── haversine.mjs          # 100 m duplicate check & 300 m AI context lookup
│   │   │   ├── promptBuilder.mjs      # Context-aware Amazon Bedrock system/user prompt
│   │   │   ├── validator.mjs          # Strict JSON sanitizer, PII phone scrubber, fallback
│   │   │   ├── planner.mjs            # "My Trunk Tonight" utility-per-minute route optimizer
│   │   │   ├── gamification.mjs       # Anti-gaming Seva score, Trust Tiers, 6 badges, Circles
│   │   │   ├── nightBrief.mjs         # Hindi dispatch briefing & privacy-safe WhatsApp summary
│   │   │   └── hinglishParser.mjs     # Deterministic local-mode Hindi/Devanagari/Hinglish parser
│   │   ├── handlers/                  # AWS Lambda handlers (api, startTranscribe, extractWithBedrock)
│   │   ├── seed/                      # Staged Indore pins & volunteer circle datasets
│   │   └── local-server.mjs           # Zero-dependency local dev server
│   └── test/core.test.mjs             # 9 automated unit tests
├── frontend/
│   ├── public/logo.svg                # Custom Awaaz Se Zaroorat brand emblem
│   └── src/
│       ├── components/                # IndoreMap, ReliefSidebar, PinDetailSheet, VoiceCaptureModal,
│       │                              # AiReviewModal, TrunkPlannerDrawer, ImpactModal, NightBriefModal, AuthGate
│       └── utils/                     # Hindi voice readback, live weather, Canvas PNG card exporter
└── docs/                              # Technical specifications & AWS deployment runbook
```

---

## Quick Start

### 1. Run Locally (Zero AWS Setup Required)

```powershell
# Terminal 1 — Start local backend (pre-seeded with 11 Indore pins & 11 volunteers)
cd backend
npm run dev
# Listening on http://127.0.0.1:4000  |  Invite code: INDORE2026

# Terminal 2 — Start frontend (auto-proxies /api to port 4000)
cd frontend
npm install
npm run dev
# Open http://localhost:5173
```

### 2. Run Automated Tests

```powershell
cd backend
npm test
# ✔ 9/9 tests passing (confidence, expiry, haversine, validator, Hinglish parser, planner, night brief, server privacy, anti-gaming Seva scoring)
```

### 3. Deploy to AWS (CloudShell + Amplify)

See the step-by-step zero-install guide in **[docs/AWS_DEPLOY_GUIDE.md](docs/AWS_DEPLOY_GUIDE.md)**:

```bash
cd backend
npm install
sam build
sam deploy --stack-name awaaz-se-zaroorat --region ap-south-1 --resolve-s3 --capabilities CAPABILITY_IAM \
  --parameter-overrides BedrockModelId=apac.amazon.nova-lite-v1:0 TranscribeMode=hi-IN VolunteerInviteCode=INDORE2026 AdminResetSecret=<your-secret> AllowedOrigin=*
```

---

## Documentation

| Document | Description |
|---|---|
| [Product & UX Specification](docs/PRODUCT_SPEC.md) | Pin lifecycle state machine, user flows, edge-case fallbacks, and privacy rules |
| [Architecture, Data Model & API](docs/ARCHITECTURE_AND_API.md) | DynamoDB schemas, confidence/priority/routing formulas, and REST API contract |
| [AI Prompts & Voice Pipeline](docs/AI_PROMPTS_AND_VOICE_FLOW.md) | Amazon Transcribe setup, Bedrock prompt engineering, validator rules, and Indore Hinglish test suite |
| [AWS Deployment Guide](docs/AWS_DEPLOY_GUIDE.md) | Browser-only AWS CloudShell (`sam deploy`), DynamoDB seeding, and AWS Amplify hosting |

---

## License

Released under the [MIT License](LICENSE).
