/**
 * Local Dev Parity Server for Awaaz Se Zaroorat.
 * Runs the exact same REST API contract & core domain logic as the AWS SAM backend,
 * pre-seeded with 11 Indore winter-night pins + realistic async voice job simulation.
 *
 * Start: node src/local-server.mjs
 */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

import { enrichPin, applyLocationPrivacy } from "./core/confidence.mjs";
import { findDuplicateCandidate, findNearbyActivePins } from "./core/haversine.mjs";
import { parseHinglishLocally } from "./core/hinglishParser.mjs";
import { makeFallbackAiResult } from "./core/validator.mjs";
import { planNightRun } from "./core/planner.mjs";
import { buildLocalNightBrief } from "./core/nightBrief.mjs";
import { computeVolunteerScoreboard } from "./core/gamification.mjs";
import { runLocalAssistant, buildCoordinatorOverview } from "./core/voiceAssistant.mjs";
import { createIndoreSeedPins } from "./seed/indorePins.mjs";
import { createIndoreSeedVolunteers } from "./seed/indoreVolunteers.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
const UPLOADS_DIR = path.resolve(__dirname, "../uploads");
const DB_PATH = path.join(DATA_DIR, "local-db.json");

const PORT = Number(process.env.PORT || 4000);
const INVITE_CODE = (process.env.VOLUNTEER_INVITE_CODE || "INDORE2026").toUpperCase();
const NIGHT_TEMP_C = Number(process.env.NIGHT_TEMP_C || 9);

const ALLOWED_AUDIO_MIMES = new Set([
  "audio/webm",
  "audio/ogg",
  "audio/opus",
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/x-m4a",
  "audio/m4a",
  "audio/wav",
  "audio/x-wav",
  "application/octet-stream",
]);

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

function loadDb() {
  if (fs.existsSync(DB_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
      if (Array.isArray(parsed.pins) && parsed.pins.length > 0) {
        const volunteers =
          Array.isArray(parsed.volunteers) && parsed.volunteers.length > 0
            ? parsed.volunteers
            : createIndoreSeedVolunteers();
        return { pins: parsed.pins, jobs: parsed.jobs || {}, volunteers };
      }
    } catch {
      // fall through to fresh seed
    }
  }
  const fresh = {
    pins: createIndoreSeedPins(),
    jobs: {},
    volunteers: createIndoreSeedVolunteers(),
  };
  saveDb(fresh);
  return fresh;
}

function saveDb(state) {
  fs.writeFileSync(DB_PATH, JSON.stringify(state, null, 2), "utf8");
}

const db = loadDb();

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type,Authorization,X-Volunteer-Id,X-Volunteer-Name",
    "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS",
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 2_000_000) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function readBinaryBody(req, maxBytes = 6 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error("Audio file exceeds 5 MB limit"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function getVolunteer(req) {
  return {
    volunteerId: String(req.headers["x-volunteer-id"] || "vol_local"),
    name: String(req.headers["x-volunteer-name"] || "Aarav").slice(0, 40),
  };
}

function getEnrichedPins(tempCelsius = NIGHT_TEMP_C) {
  const initial = db.pins.map((p) => enrichPin(p, { tempCelsius }));
  const { trustWeightByVolunteerId } = computeVolunteerScoreboard(db.volunteers || [], initial);
  return db.pins
    .map((p) => enrichPin(p, { tempCelsius, trustWeightByVolunteerId }))
    .sort((a, b) => b.priorityScore - a.priorityScore);
}

async function analyzeWithAi(transcript, nearbyPins) {
  if (process.env.USE_REAL_AWS_BEDROCK === "true") {
    try {
      const { runBedrockExtraction } = await import("./handlers/extractWithBedrock.mjs");
      return await runBedrockExtraction(transcript, nearbyPins);
    } catch (err) {
      console.warn("Falling back to local Hinglish parser:", err.message);
    }
  }
  return parseHinglishLocally(transcript, nearbyPins);
}

function triggerLocalAsyncPipeline(jobId) {
  const job = db.jobs[jobId];
  if (!job) return;

  job.status = "transcribing";
  job.updatedAt = new Date().toISOString();
  saveDb(db);

  // Stage 1 -> Stage 2: Transcribing -> Extracting
  setTimeout(() => {
    const current = db.jobs[jobId];
    if (!current) return;
    current.status = "extracting";
    current.updatedAt = new Date().toISOString();
    saveDb(db);

    // Stage 2 -> Ready (never fabricate a transcript if none was captured)
    setTimeout(async () => {
      const readyJob = db.jobs[jobId];
      if (!readyJob) return;

      const enriched = getEnrichedPins();
      const nearbyPins = findNearbyActivePins(enriched, readyJob.lat, readyJob.lng, 300);
      const transcript = (readyJob.transcriptHint || "").trim();

      const aiResult = transcript
        ? await analyzeWithAi(transcript, nearbyPins)
        : makeFallbackAiResult(
            "Local mode cannot transcribe raw audio without Amazon Transcribe. Type the Hinglish note above and click Re-extract, or fill fields manually."
          );

      readyJob.status = "ready";
      readyJob.transcript = transcript;
      readyJob.nearbyPins = nearbyPins;
      readyJob.aiResult = aiResult;
      readyJob.updatedAt = new Date().toISOString();
      saveDb(db);
    }, 650);
  }, 650);
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type,Authorization,X-Volunteer-Id,X-Volunteer-Name",
      "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS",
    });
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host || `localhost:${PORT}`}`);
  const pathname = url.pathname;
  const method = req.method || "GET";
  const volunteer = getVolunteer(req);
  const nowIso = new Date().toISOString();

  try {
    // Health
    if (method === "GET" && pathname === "/api/health") {
      return sendJson(res, 200, {
        ok: true,
        mode: process.env.USE_REAL_AWS_BEDROCK === "true" ? "local+bedrock" : "local",
        city: "Indore",
        tempCelsius: NIGHT_TEMP_C,
        pinCount: db.pins.length,
        inviteHint: INVITE_CODE,
      });
    }

    // Volunteer Registration (Circle, Home Zone, Transport, Dignity Pledge)
    if (method === "POST" && pathname === "/api/auth/register") {
      const body = await readJsonBody(req);
      const name = String(body.name || "").trim().slice(0, 50);
      const email = String(body.email || "").trim().toLowerCase().slice(0, 80);
      const code = String(body.inviteCode || "").trim().toUpperCase();
      const circle = String(body.circle || "Independent").trim().slice(0, 60) || "Independent";
      const zone = String(body.zone || "rajwada").trim().slice(0, 32) || "rajwada";
      const transport = ["car", "two_wheeler", "on_foot"].includes(body.transport) ? body.transport : "two_wheeler";

      if (!name) return sendJson(res, 400, { error: "Please enter your full name." });
      if (code !== INVITE_CODE) {
        return sendJson(res, 403, { error: `Invalid invite code. Use "${INVITE_CODE}" for Indore night relief.` });
      }
      if (!body.pledgeAccepted) {
        return sendJson(res, 400, { error: "Please accept the Dignity & Privacy Pledge to register." });
      }

      const keySeed = email || name.toLowerCase();
      const volunteerId = `vol_${crypto.createHash("sha1").update(keySeed).digest("hex").slice(0, 8)}`;
      const profile = {
        volunteerId,
        name,
        email,
        circle,
        zone,
        transport,
        city: "Indore",
        pledgeAcceptedAt: nowIso,
        createdAt: nowIso,
      };

      const existingIdx = (db.volunteers || []).findIndex((v) => v.volunteerId === volunteerId);
      if (existingIdx !== -1) {
        db.volunteers[existingIdx] = { ...db.volunteers[existingIdx], ...profile };
      } else {
        db.volunteers = [...(db.volunteers || []), profile];
      }
      saveDb(db);
      return sendJson(res, 200, profile);
    }

    // Returning Volunteer Sign-In (or legacy /api/auth/join)
    if (method === "POST" && (pathname === "/api/auth/login" || pathname === "/api/auth/join")) {
      const body = await readJsonBody(req);
      const email = String(body.email || "").trim().toLowerCase();
      const name = String(body.name || "").trim().slice(0, 50);
      const code = String(body.inviteCode || "").trim().toUpperCase();
      if (code !== INVITE_CODE) {
        return sendJson(res, 403, { error: `Invalid invite code. Use "${INVITE_CODE}" for Indore night relief.` });
      }

      const matched =
        (email && (db.volunteers || []).find((v) => v.email?.toLowerCase() === email)) ||
        (name && (db.volunteers || []).find((v) => v.name?.toLowerCase() === name.toLowerCase()));

      if (matched) {
        return sendJson(res, 200, { ...matched, city: "Indore" });
      }
      if (!name) {
        return sendJson(res, 404, { error: "No volunteer found with that email. Switch to Register to join." });
      }

      const volunteerId = `vol_${crypto.createHash("sha1").update((email || name).toLowerCase()).digest("hex").slice(0, 8)}`;
      const profile = {
        volunteerId,
        name,
        email,
        circle: "Independent",
        zone: "rajwada",
        transport: "two_wheeler",
        city: "Indore",
        pledgeAcceptedAt: nowIso,
        createdAt: nowIso,
      };
      db.volunteers = [...(db.volunteers || []), profile];
      saveDb(db);
      return sendJson(res, 200, profile);
    }

    // Live Volunteer Impact & Indore Circles Standings
    if (method === "GET" && pathname === "/api/volunteers/leaderboard") {
      const enriched = getEnrichedPins();
      const board = computeVolunteerScoreboard(db.volunteers || [], enriched);
      const myProfile =
        board.volunteers.find((v) => v.volunteerId === volunteer.volunteerId) || null;
      return sendJson(res, 200, { myProfile, ...board });
    }

    // Request presigned upload URL (returns local PUT endpoint mimicking S3 presigned URL)
    if (method === "POST" && pathname === "/api/upload-url") {
      const body = await readJsonBody(req);
      const contentType = String(body.contentType || "audio/webm").split(";")[0].toLowerCase();
      if (!ALLOWED_AUDIO_MIMES.has(contentType) && !contentType.startsWith("audio/")) {
        return sendJson(res, 400, {
          error: "Audio-only uploads allowed. Photos are strictly blocked to protect privacy.",
        });
      }

      const ext = String(body.ext || "webm").replace(/[^a-z0-9]/gi, "").slice(0, 6) || "webm";
      const jobId = `job_${crypto.randomBytes(5).toString("hex")}`;

      db.jobs[jobId] = {
        jobId,
        s3Key: `audio/${jobId}.${ext}`,
        lat: Number(body.lat) || 22.7196,
        lng: Number(body.lng) || 75.8577,
        source: body.source === "whatsapp_import" ? "whatsapp_import" : "mic",
        transcriptHint: typeof body.transcriptHint === "string" ? body.transcriptHint.slice(0, 400) : "",
        fileName: typeof body.fileName === "string" ? body.fileName.slice(0, 120) : "",
        status: "uploaded",
        reportedBy: volunteer,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      saveDb(db);

      return sendJson(res, 200, {
        jobId,
        uploadUrl: `/api/local-upload/${jobId}`,
        s3Key: `audio/${jobId}.${ext}`,
        contentType,
      });
    }

    // Local S3-emulated audio upload endpoint
    const uploadMatch = pathname.match(/^\/api\/local-upload\/([^/]+)$/);
    if (method === "PUT" && uploadMatch) {
      const jobId = uploadMatch[1];
      const job = db.jobs[jobId];
      if (!job) return sendJson(res, 404, { error: "Voice job not found." });

      const audioBuffer = await readBinaryBody(req);
      const outPath = path.join(UPLOADS_DIR, path.basename(job.s3Key));
      fs.writeFileSync(outPath, audioBuffer);
      job.audioBytes = audioBuffer.length;

      triggerLocalAsyncPipeline(jobId);
      return sendJson(res, 200, { ok: true, jobId, bytes: audioBuffer.length });
    }

    // Poll async voice job
    const jobMatch = pathname.match(/^\/api\/jobs\/([^/]+)$/);
    if (method === "GET" && jobMatch) {
      const job = db.jobs[jobMatch[1]];
      if (!job) return sendJson(res, 404, { error: "Voice job not found." });
      return sendJson(res, 200, job);
    }

    // Re-analyze edited transcript with context-aware AI
    if (method === "POST" && pathname === "/api/voice/analyze") {
      const body = await readJsonBody(req);
      const transcript = String(body.transcript || "").trim();
      if (!transcript) return sendJson(res, 400, { error: "Transcript is required." });
      const lat = Number(body.lat) || 22.7196;
      const lng = Number(body.lng) || 75.8577;
      const nearbyPins = findNearbyActivePins(getEnrichedPins(), lat, lng, 300);
      const aiResult = await analyzeWithAi(transcript, nearbyPins);
      return sendJson(res, 200, { transcript, nearbyPins, aiResult });
    }

    // List pins (enforces server-side Fog-of-Warmth area privacy by default)
    if (method === "GET" && pathname === "/api/pins") {
      const tempCelsius = url.searchParams.get("tempC") ? Number(url.searchParams.get("tempC")) : NIGHT_TEMP_C;
      const statusFilter = url.searchParams.get("status");
      const privacyEnabled = url.searchParams.get("privacy") !== "false";
      let pins = getEnrichedPins(tempCelsius).map((p) => applyLocationPrivacy(p, { privacyEnabled }));
      if (statusFilter && statusFilter !== "all") {
        pins = pins.filter((p) => p.effectiveStatus === statusFilter);
      }
      return sendJson(res, 200, { city: "Indore", tempCelsius, privacyEnabled, count: pins.length, pins });
    }

    // Create pin (with 100 m duplicate check)
    if (method === "POST" && pathname === "/api/pins") {
      const body = await readJsonBody(req);
      const lat = Number(body.lat);
      const lng = Number(body.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        return sendJson(res, 400, { error: "Valid lat and lng are required." });
      }

      const duplicate = findDuplicateCandidate(getEnrichedPins(), lat, lng, 100);
      if (duplicate && !body.forceNew) {
        return sendJson(res, 409, {
          code: "DUPLICATE_NEARBY",
          message: `Existing spot "${duplicate.areaName}" is ${duplicate.distanceMeters}m away. Merge as confirmation instead?`,
          duplicate,
        });
      }

      const pin = {
        pinId: `pin_${crypto.randomBytes(4).toString("hex")}`,
        city: "Indore",
        areaName: String(body.areaName || body.landmarkHint || "Indore Night Spot").slice(0, 80),
        landmarkHint: body.landmarkHint ? String(body.landmarkHint).slice(0, 140) : "",
        lat,
        lng,
        countMin: body.countMin ?? null,
        countMax: body.countMax ?? null,
        initialCountMin: body.countMin ?? null,
        initialCountMax: body.countMax ?? null,
        groups: Array.isArray(body.groups) ? body.groups : [],
        needs: Array.isArray(body.needs) && body.needs.length > 0 ? body.needs : ["blankets"],
        urgency: body.urgency || "medium",
        transcript: String(body.transcript || "").slice(0, 500),
        status: "open",
        reportedBy: volunteer,
        confirmations: [],
        deliveries: [],
        claim: null,
        servedBy: null,
        servedAt: null,
        clearedAt: null,
        createdAt: nowIso,
        lastActivityAt: nowIso,
      };
      db.pins.unshift(pin);
      saveDb(db);
      return sendJson(res, 201, { pin: enrichPin(pin, { tempCelsius: NIGHT_TEMP_C }) });
    }

    // Pin actions
    const actionMatch = pathname.match(/^\/api\/pins\/([^/]+)\/(confirm|claim|unclaim|partial|served|cleared)$/);
    if (method === "POST" && actionMatch) {
      const [, pinId, action] = actionMatch;
      const idx = db.pins.findIndex((p) => p.pinId === pinId);
      if (idx === -1) return sendJson(res, 404, { error: "Pin not found." });

      const body = await readJsonBody(req);
      const pin = db.pins[idx];

      if (action === "confirm") {
        const confirmations = Array.isArray(pin.confirmations) ? [...pin.confirmations] : [];
        const hasFieldUpdate =
          (body.countMin !== undefined && body.countMin !== null) ||
          (body.countMax !== undefined && body.countMax !== null) ||
          (Array.isArray(body.needs) && body.needs.length > 0) ||
          Boolean(body.transcript);
        const existingIdx = confirmations.findIndex((c) => c.volunteerId === volunteer.volunteerId);
        if (existingIdx !== -1 && !hasFieldUpdate) {
          return sendJson(res, 409, { error: "You have already confirmed this spot." });
        }
        if (existingIdx !== -1) {
          confirmations[existingIdx] = { volunteerId: volunteer.volunteerId, name: volunteer.name, at: nowIso };
        } else {
          confirmations.push({ volunteerId: volunteer.volunteerId, name: volunteer.name, at: nowIso });
        }
        pin.confirmations = confirmations;
        if (body.countMin !== undefined && body.countMin !== null) pin.countMin = Number(body.countMin);
        if (body.countMax !== undefined && body.countMax !== null) pin.countMax = Number(body.countMax);
        if (Array.isArray(body.needs) && body.needs.length > 0) {
          pin.needs = [...new Set([...(pin.needs || []), ...body.needs])];
        }
        if (body.transcript) {
          pin.transcript = `${pin.transcript}\n[Update · ${volunteer.name}]: ${body.transcript}`.slice(0, 800);
        }
        pin.lastActivityAt = nowIso;
      } else if (action === "claim") {
        const enriched = enrichPin(pin, { tempCelsius: NIGHT_TEMP_C });
        if (enriched.effectiveStatus === "claimed" && enriched.activeClaim?.volunteerId !== volunteer.volunteerId) {
          return sendJson(res, 409, {
            error: `Already claimed by ${enriched.activeClaim.name} (${enriched.claimMinutesLeft}m left).`,
          });
        }
        const etaMinutes = Math.max(15, Math.min(180, Number(body.etaMinutes) || 60));
        pin.status = "claimed";
        pin.claim = {
          volunteerId: volunteer.volunteerId,
          name: volunteer.name,
          claimedAt: nowIso,
          expiresAt: new Date(Date.now() + etaMinutes * 60_000).toISOString(),
          etaMinutes,
        };
        pin.lastActivityAt = nowIso;
      } else if (action === "unclaim") {
        pin.status = "open";
        pin.claim = null;
        pin.lastActivityAt = nowIso;
      } else if (action === "partial") {
        const blankets = Math.max(0, Number(body.blankets) || 0);
        const food = Math.max(0, Number(body.food) || 0);
        const warmClothes = Math.max(0, Number(body.warmClothes) || 0);
        const helped = Math.max(blankets, food, warmClothes, 1);

        pin.deliveries = [
          ...(pin.deliveries || []),
          {
            volunteerId: volunteer.volunteerId,
            name: volunteer.name,
            blankets,
            food,
            warmClothes,
            note: String(body.note || "").slice(0, 160),
            at: nowIso,
          },
        ];

        if (body.remainingMin !== undefined && body.remainingMin !== null) {
          pin.countMin = Math.max(1, Number(body.remainingMin));
        } else if (pin.countMin !== null) {
          pin.countMin = Math.max(1, pin.countMin - helped);
        }

        if (body.remainingMax !== undefined && body.remainingMax !== null) {
          pin.countMax = Math.max(pin.countMin || 1, Number(body.remainingMax));
        } else if (pin.countMax !== null) {
          pin.countMax = Math.max(pin.countMin || 1, pin.countMax - helped);
        }

        pin.status = "open";
        pin.claim = null;
        pin.lastActivityAt = nowIso;
      } else if (action === "served") {
        pin.status = "served";
        pin.claim = null;
        pin.servedBy = volunteer;
        pin.servedAt = nowIso;
        pin.lastActivityAt = nowIso;
      } else if (action === "cleared") {
        pin.status = "cleared";
        pin.claim = null;
        pin.clearedAt = nowIso;
        pin.lastActivityAt = nowIso;
      }

      saveDb(db);
      return sendJson(res, 200, { pin: enrichPin(pin, { tempCelsius: NIGHT_TEMP_C }) });
    }

    // "My Trunk Tonight" Planner
    if (method === "POST" && pathname === "/api/planner/run") {
      const body = await readJsonBody(req);
      const tempCelsius = typeof body.tempCelsius === "number" ? body.tempCelsius : NIGHT_TEMP_C;
      const plan = planNightRun(getEnrichedPins(tempCelsius), body);
      return sendJson(res, 200, plan);
    }

    // Atomic 1-tap Claim Entire Run
    if (method === "POST" && pathname === "/api/planner/claim-run") {
      const body = await readJsonBody(req);
      const stops = Array.isArray(body.stops) ? body.stops : [];
      if (stops.length === 0) return sendJson(res, 400, { error: "No stops to claim." });

      const claimedPins = [];
      for (const stop of stops) {
        const pin = db.pins.find((p) => p.pinId === stop.pinId);
        if (!pin) continue;
        const etaMinutes = Math.max(20, Math.min(180, Number(stop.etaMinutes) || 60));
        pin.status = "claimed";
        pin.claim = {
          volunteerId: volunteer.volunteerId,
          name: volunteer.name,
          claimedAt: nowIso,
          expiresAt: new Date(Date.now() + etaMinutes * 60_000).toISOString(),
          etaMinutes,
        };
        pin.lastActivityAt = nowIso;
        claimedPins.push(enrichPin(pin, { tempCelsius: NIGHT_TEMP_C }));
      }
      saveDb(db);
      return sendJson(res, 200, { claimedCount: claimedPins.length, pins: claimedPins });
    }

    // Hands-Free Hindi Voice Assistant ("Awaaz Copilot")
    if (method === "POST" && pathname === "/api/assistant/ask") {
      const body = await readJsonBody(req);
      const queryText = String(body.query || "").trim();
      if (!queryText) return sendJson(res, 400, { error: "Question is required." });
      const tempCelsius = typeof body.tempCelsius === "number" ? body.tempCelsius : NIGHT_TEMP_C;
      const pins = getEnrichedPins(tempCelsius);
      const result = runLocalAssistant(queryText, pins, { tempCelsius });
      return sendJson(res, 200, { ...result, poweredBy: "local-copilot" });
    }

    // City Coordinator / Superadmin Read-Only Portal
    if (method === "GET" && pathname === "/api/admin/overview") {
      const secret = String(req.headers["x-admin-secret"] || "").trim();
      const expected = (process.env.ADMIN_RESET_SECRET || "indore-reset-2026").trim();
      if (secret && secret !== expected) {
        return sendJson(res, 403, { error: "Invalid Coordinator passcode. Demo passcode: indore-reset-2026" });
      }
      const pins = getEnrichedPins();
      const scoreboard = computeVolunteerScoreboard(db.volunteers || [], pins);
      return sendJson(res, 200, buildCoordinatorOverview(db.volunteers || [], pins, scoreboard));
    }

    // Tonight's AI Dispatch Brief (Spoken Hindi + Privacy-Safe WhatsApp Blast)
    if (method === "POST" && pathname === "/api/brief/tonight") {
      const body = await readJsonBody(req);
      const tempCelsius = typeof body.tempCelsius === "number" ? body.tempCelsius : NIGHT_TEMP_C;
      const brief = buildLocalNightBrief(getEnrichedPins(tempCelsius), { tempCelsius, city: "Indore" });
      return sendJson(res, 200, brief);
    }

    // Reset Indore demo seed data
    if (method === "POST" && pathname === "/api/admin/reset-seed") {
      db.pins = createIndoreSeedPins();
      db.jobs = {};
      // Preserve any newly registered user while restoring seeded Indore volunteers
      const seedVols = createIndoreSeedVolunteers();
      const seedIds = new Set(seedVols.map((v) => v.volunteerId));
      const customVols = (db.volunteers || []).filter((v) => !seedIds.has(v.volunteerId));
      db.volunteers = [...seedVols, ...customVols];
      saveDb(db);
      return sendJson(res, 200, { ok: true, seeded: db.pins.length, volunteers: db.volunteers.length });
    }

    return sendJson(res, 404, { error: `Route not found: ${method} ${pathname}` });
  } catch (err) {
    console.error("Local server error:", err);
    return sendJson(res, 500, { error: err.message || "Internal error" });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`\n🔥 Awaaz Se Zaroorat API listening on http://127.0.0.1:${PORT}`);
  console.log(`   City: Indore (${NIGHT_TEMP_C}°C night) | Seeded pins: ${db.pins.length} | Invite code: ${INVITE_CODE}\n`);
});
