# Technical Architecture, Data Model & API Contract

## 1. System Architecture (AWS Serverless + Local Parity Mode)

The backend is designed as an **AWS SAM Serverless** stack with a shared pure-JS **domain engine** (`backend/src/core/`) used identically by both the AWS Lambda handlers and the local dev server.

```mermaid
flowchart TB
    subgraph Client["Mobile-First Web App (React + Vite + Leaflet on AWS Amplify)"]
        UI["Map View + My Trunk Planner"]
        REC["MediaRecorder + WhatsApp Audio Upload"]
        REV["AI Review / Merge / Manual Fallback Card"]
    end

    subgraph API["Amazon API Gateway (REST + Cognito Authorizer)"]
        EP1["POST /upload-url"]
        EP2["GET /jobs/{jobId}"]
        EP3["GET/POST /pins & Actions"]
        EP4["POST /planner/run & /planner/claim-run"]
    end

    subgraph AsyncAI["Async Voice-to-State Pipeline"]
        S3["Amazon S3 (Audio Bucket)"]
        L1["Lambda: startTranscribe"]
        TR["Amazon Transcribe (hi-IN + en-IN)"]
        EB["EventBridge: Transcribe Job Completed"]
        L2["Lambda: extractWithBedrock"]
        BR["Amazon Bedrock (Converse API)"]
    end

    subgraph Data["Amazon DynamoDB"]
        T1[("Pins Table")]
        T2[("VoiceJobs Table")]
    end

    REC --> EP1 --> S3
    S3 -->|ObjectCreated| L1 --> TR
    TR -->|StateChange: COMPLETED| EB --> L2
    L2 -->|Query nearby open pins < 300m| T1
    L2 -->|Transcript + Nearby Pins| BR
    L2 -->|Write structured proposal| T2
    REV -->|Poll job status| EP2 --> T2
    REV -->|Confirm / Save| EP3 --> T1
    UI --> EP3
    UI --> EP4 --> T1
```

### AWS Services Used (Winter Hacks Alignment)
| Layer | AWS Service | Role |
|---|---|---|
| Hosting | **AWS Amplify** | Serves React + Vite mobile web app |
| API | **Amazon API Gateway** | REST endpoints with CORS + Cognito JWT auth |
| Compute | **AWS Lambda** (Node.js 20) | API handlers, Transcribe trigger, Bedrock extractor |
| Audio Storage | **Amazon S3** | Direct browser uploads via short-lived presigned PUT URLs (audio-only MIME + 5 MB cap, 24h lifecycle auto-delete) |
| Speech-to-Text | **Amazon Transcribe** | Hindi/Hinglish speech recognition |
| Orchestration | **Amazon EventBridge** | Triggers Bedrock extraction when Transcribe job completes |
| GenAI Extraction | **Amazon Bedrock** | Context-aware transcript → structured JSON action (`new_pin`, `confirm_update`, `partial_delivery`, `spot_empty`) |
| Database | **Amazon DynamoDB** | `Pins` and `VoiceJobs` tables with conditional writes |
| Auth | **Amazon Cognito** | Volunteer-only access (enabled via flag; invite-code fallback in local dev) |

### Local Dev Parity Mode
To let the team develop, iterate, and rehearse demos immediately without waiting on AWS deployment:
- `backend/local-server.mjs` exposes the **exact same REST endpoints** on `http://localhost:4000`.
- Reuses the **exact same core modules** (`confidence.mjs`, `haversine.mjs`, `planner.mjs`, `validator.mjs`, `promptBuilder.mjs`).
- Stores data in a JSON-backed local store pre-seeded with **10 realistic Indore winter-night pins**.
- For voice jobs in local mode:
  - If AWS credentials + `USE_REAL_AWS_AI=true` are configured, calls real **Amazon Transcribe / Bedrock**.
  - Otherwise, runs a fast local Hinglish transcript simulator/parser (and allows typing/pasting or editing any Hindi/Hinglish transcript directly in the UI for deterministic testing of all 4 AI actions).

---

## 2. DynamoDB Data Model

### Table 1: `AwaazPins` (PK: `pinId`)

```json
{
  "pinId": "pin_ind_01",
  "city": "Indore",
  "areaName": "Rajwada Flyover South",
  "landmarkHint": "Underneath south pillar near old tea stall",
  "lat": 22.7186,
  "lng": 75.8551,
  "countMin": 5,
  "countMax": 6,
  "initialCountMin": 5,
  "initialCountMax": 6,
  "groups": ["children", "women"],
  "needs": ["blankets", "food"],
  "urgency": "high",
  "transcript": "Rajwada flyover ke neeche kuch 5-6 log hain, do bachche bhi hain, kambal aur khana chahiye.",
  "status": "open",
  "reportedBy": {
    "volunteerId": "vol_aarav",
    "name": "Aarav"
  },
  "confirmations": [
    {
      "volunteerId": "vol_priya",
      "name": "Priya",
      "at": "2026-12-17T21:15:00+05:30"
    }
  ],
  "deliveries": [
    {
      "volunteerId": "vol_kabir",
      "name": "Kabir",
      "blankets": 2,
      "food": 0,
      "warmClothes": 0,
      "note": "Gave 2 blankets to family with children",
      "at": "2026-12-17T21:40:00+05:30"
    }
  ],
  "claim": {
    "volunteerId": "vol_riya",
    "name": "Riya",
    "claimedAt": "2026-12-17T22:05:00+05:30",
    "expiresAt": "2026-12-17T23:05:00+05:30",
    "etaMinutes": 60
  },
  "servedBy": null,
  "servedAt": null,
  "clearedAt": null,
  "createdAt": "2026-12-17T20:10:00+05:30",
  "lastActivityAt": "2026-12-17T21:40:00+05:30"
}
```

#### Computed Fields (Added at Read Time — Never Stale)
| Field | Type | Description |
|---|---|---|
| `effectiveStatus` | `"open" \| "partial" \| "claimed" \| "served" \| "cleared"` | Resolves expired claims back to `open`/`partial` automatically |
| `claimExpired` | `boolean` | `true` if a claim existed and `now > claim.expiresAt` |
| `claimMinutesLeft` | `number \| null` | Remaining minutes on an active claim |
| `confidence` | `number` (`0.00–1.00`) | Calculated from confirmations + age decay |
| `freshnessTier` | `"tonight" \| "recent" \| "stale"` | `"tonight"` (≤ 8h), `"recent"` (8–30h), `"stale"` (> 30h) |
| `priorityScore` | `number` (`0–100`) | Cold-night triage score used by priority sort & run planner |

### Table 2: `AwaazVoiceJobs` (PK: `jobId`, TTL: 24 hours)

```json
{
  "jobId": "job_9a7c2e",
  "s3Key": "audio/2026-12-17/job_9a7c2e.webm",
  "lat": 22.7192,
  "lng": 75.8555,
  "source": "mic | whatsapp_import",
  "status": "uploaded | transcribing | extracting | ready | failed",
  "transcript": "Rajwada flyover ke neeche abhi 2 kambal de diye, 3 log aur bache hain",
  "aiResult": {
    "action": "partial_delivery",
    "matchedPinId": "pin_ind_01",
    "matchReason": "Within 85m of Rajwada Flyover South and mentions delivering 2 blankets there",
    "countMin": 3,
    "countMax": 3,
    "delivered": { "blankets": 2, "food": 0, "warmClothes": 0 },
    "groups": [],
    "needs": ["blankets"],
    "urgency": "high",
    "landmarkHint": "Rajwada flyover ke neeche",
    "fallback": false
  },
  "nearbyPins": [
    { "pinId": "pin_ind_01", "areaName": "Rajwada Flyover South", "distanceMeters": 85 }
  ],
  "createdAt": "2026-12-17T22:15:00+05:30",
  "ttl": 1797612300
}
```

---

## 3. Core Algorithms & Formulas

### 3.1 Confidence & Freshness (Read-Time)
```js
const hoursSinceActivity = (now - lastActivityAt) / 3_600_000;
const daysSinceActivity = hoursSinceActivity / 24;

const base = 0.40;
const confirmBoost = Math.min(0.45, confirmations.length * 0.15);
const tonightBonus = hoursSinceActivity <= 8 ? 0.10 : 0;
const agePenalty = Math.max(0, (daysSinceActivity - 0.33) * 0.12); // decays after 8 hours

const confidence = clamp(base + confirmBoost + tonightBonus - agePenalty, 0.05, 1.0);

const freshnessTier =
  hoursSinceActivity <= 8 ? "tonight" :
  hoursSinceActivity <= 30 ? "recent" : "stale";
```

### 3.2 Time-Boxed Claim Resolution (Read-Time)
```js
if (pin.status === "claimed" && pin.claim && new Date(pin.claim.expiresAt) <= now) {
  effectiveStatus = pin.deliveries.length > 0 ? "partial" : "open";
  claimExpired = true;
}
```
> Zero background cron jobs needed. When another volunteer claims it, DynamoDB conditional expression allows overwrite if `status IN (open, partial)` OR `claim.expiresAt < :nowIso`.

### 3.3 Cold-Night Priority Score (`0–100`)
Used to rank open/partial pins and feed **"My Trunk Tonight"**:
- **Urgency weight (0–30):** `high = 30`, `medium = 18`, `low = 8`
- **Vulnerable groups (0–25):** `+15` if `children`, `+10` if `elderly`, `+5` if `disabled` or `women` (capped at 25)
- **Tonight cold factor (0–15):** Scales with tonight's city temperature `T` (e.g., Indore winter night `8°C`): `clamp((16 - T) * 1.5, 0, 15)`
- **Confidence & freshness (0–20):** `round(confidence * 20)`
- **Wait-time boost (0–10):** `+2` per hour open tonight (capped at 10)

### 3.4 Duplicate Check & Context Window (Haversine)
- **300 m window:** Passed into Amazon Bedrock so the AI can recognize updates, confirmations, partial deliveries, or cleared reports on nearby spots.
- **100 m threshold:** When saving a `new_pin`, if any active pin (`open` / `partial` / `claimed`) is within **100 m**, the UI prompts *"Same spot as [Area Name] (XX m away)?"* with one-tap merge-as-confirmation.

### 3.5 "My Trunk Tonight" Micro-Route Planner
**Inputs:** `{ startLat, startLng, blankets, food, warmClothes, timeBudgetMinutes, tempCelsius }`

**Algorithm (Deterministic, fast, <10 ms in Lambda):**
1. Filter pins to `effectiveStatus IN ("open", "partial")` and `confidence >= 0.25`.
2. For each candidate pin, compute **Trunk Match Score**:
   - Check overlap between volunteer's remaining inventory (`blankets > 0`, `food > 0`, `warmClothes > 0`) and pin's `needs`.
   - Exclude pins whose *only* need is something the volunteer doesn't carry (e.g., `medical` only when carrying blankets).
   - Estimate stop time = `8 min` service time + travel time (assuming Indore night speed `22 km/h` × road-factor `1.35`).
3. **Greedy Utility-per-Minute Selection (up to 3 stops):**
   - Start at `(currentLat, currentLng)` with remaining inventory and `timeRemaining = timeBudgetMinutes`.
   - At each step, score each remaining eligible pin:
     $$\text{stopScore} = \frac{\text{priorityScore} \times (0.6 + 0.4 \times \text{inventoryCoverage})}{\text{travelMinutes} + 8}$$
   - Pick the highest-scoring pin that fits within `timeRemaining`, decrement remaining inventory (`min(available, pin.countMax)`), advance `(currentLat, currentLng)` to that pin, and repeat up to 3 stops.
4. Compute **Staggered ETAs** for one-tap batch claim:
   - Stop 1 ETA = `max(35, cumulativeArrivalMin + 25)`
   - Stop 2 ETA = `max(60, cumulativeArrivalMin + 35)`
   - Stop 3 ETA = `max(90, cumulativeArrivalMin + 40)`
5. Return ordered stops, total distance (km), estimated minutes, inventory allocation per stop, and human-readable reasons for each stop.

---

## 4. REST API Contract

Base URL: `/api` (Local: `http://localhost:4000/api` · AWS: `https://<api-id>.execute-api.<region>.amazonaws.com/prod/api`)  
Auth Header: `X-Volunteer-Id` + `X-Volunteer-Name` (Local) / `Authorization: Bearer <CognitoJWT>` (AWS)

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health` | Health check + runtime mode (`aws` or `local`) + current night temperature |
| `POST` | `/auth/join` | Lightweight volunteer invite-code login (Local/MVP; swapped/backed by Cognito in AWS) |
| `POST` | `/upload-url` | Request presigned S3 PUT URL + creates `jobId` in `VoiceJobs` |
| `POST` | `/voice/analyze` | *(Local parity / direct text fallback)* Runs the exact Bedrock context-aware extraction pipeline on uploaded audio or transcript |
| `GET` | `/jobs/{jobId}` | Poll async voice-job status (`uploaded` → `transcribing` → `extracting` → `ready` / `failed`) |
| `GET` | `/pins` | List pins with computed `confidence`, `effectiveStatus`, `freshnessTier`, `priorityScore`, optional `?status=` & `?tempC=` |
| `POST` | `/pins` | Save a reviewed new pin (returns `nearbyDuplicate` warning if `<100m` unless `forceNew: true`) |
| `POST` | `/pins/{id}/confirm` | Add a confirmation, optionally update `countMin`/`countMax`/`needs` |
| `POST` | `/pins/{id}/claim` | Claim a pin with `{ etaMinutes: 30 \| 60 \| 90 }` |
| `POST` | `/pins/{id}/unclaim` | Release a claim voluntarily |
| `POST` | `/pins/{id}/partial` | Log partial delivery `{ blankets, food, warmClothes, note }` and decrement remaining count |
| `POST` | `/pins/{id}/served` | Mark pin fully served (`status: "served"`, `servedAt`) |
| `POST` | `/pins/{id}/cleared` | Mark spot empty / people moved (`status: "cleared"`) |
| `POST` | `/planner/run` | Compute optimal 2–3 stop **"My Trunk Tonight"** micro-route |
| `POST` | `/planner/claim-run` | Atomically claim all stops in a planned run with staggered ETAs |

### Example Request & Response: `POST /planner/run`

**Request:**
```json
{
  "startLat": 22.7533,
  "startLng": 75.8937,
  "blankets": 8,
  "food": 6,
  "warmClothes": 0,
  "timeBudgetMinutes": 60,
  "tempCelsius": 9
}
```

**Response:**
```json
{
  "summary": {
    "stopCount": 3,
    "estimatedMinutes": 47,
    "totalDistanceKm": 8.4,
    "peopleCoveredMin": 8,
    "peopleCoveredMax": 11,
    "allocation": { "blanketsUsed": 8, "foodUsed": 6, "warmClothesUsed": 0 }
  },
  "stops": [
    {
      "order": 1,
      "pinId": "pin_ind_04",
      "areaName": "Vijay Nagar Flyover",
      "travelMinutes": 6,
      "suggestedEtaMinutes": 40,
      "dropItems": { "blankets": 3, "food": 2, "warmClothes": 0 },
      "reason": "Children present · High urgency · Verified 35m ago · 1.2 km away"
    }
  ]
}
```
