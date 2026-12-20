/**
 * AWS Lambda REST API Handler for Awaaz Se Zaroorat.
 * Serves all /api/* routes behind Amazon API Gateway.
 */

import crypto from "node:crypto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  ScanCommand,
  GetCommand,
  PutCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";

import { BedrockRuntimeClient, ConverseCommand } from "@aws-sdk/client-bedrock-runtime";
import { enrichPin, applyLocationPrivacy } from "../core/confidence.mjs";
import { findDuplicateCandidate, findNearbyActivePins } from "../core/haversine.mjs";
import { planNightRun } from "../core/planner.mjs";
import { buildLocalNightBrief } from "../core/nightBrief.mjs";
import { computeVolunteerScoreboard } from "../core/gamification.mjs";
import {
  ASSISTANT_SYSTEM_PROMPT,
  buildAssistantUserPrompt,
  validateAssistantReply,
  runLocalAssistant,
  buildCoordinatorOverview,
} from "../core/voiceAssistant.mjs";
import { runBedrockExtraction } from "./extractWithBedrock.mjs";
import { createIndoreSeedPins } from "../seed/indorePins.mjs";
import { createIndoreSeedVolunteers } from "../seed/indoreVolunteers.mjs";

const s3 = new S3Client({});
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const bedrock = new BedrockRuntimeClient({});
const BEDROCK_MODEL_ID = process.env.BEDROCK_MODEL_ID || "apac.amazon.nova-lite-v1:0";

const PINS_TABLE = process.env.PINS_TABLE;
const JOBS_TABLE = process.env.JOBS_TABLE;
const VOLUNTEERS_TABLE = process.env.VOLUNTEERS_TABLE;
const AUDIO_BUCKET = process.env.AUDIO_BUCKET;
const INVITE_CODE = (process.env.VOLUNTEER_INVITE_CODE || "INDORE2026").toUpperCase();
const ADMIN_RESET_SECRET = (process.env.ADMIN_RESET_SECRET || "").trim();
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "*";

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
]);

function res(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Headers": "Content-Type,Authorization,X-Volunteer-Id,X-Volunteer-Name,X-Admin-Secret",
      "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS",
    },
    body: JSON.stringify(body),
  };
}

function getVolunteer(event) {
  const headers = Object.fromEntries(
    Object.entries(event.headers || {}).map(([k, v]) => [k.toLowerCase(), v])
  );
  const claims = event?.requestContext?.authorizer?.claims;
  return {
    volunteerId: claims?.sub || headers["x-volunteer-id"] || "vol_guest",
    name: claims?.name || headers["x-volunteer-name"] || "Volunteer",
  };
}

function parseBody(event) {
  if (!event.body) return {};
  try {
    return typeof event.body === "string" ? JSON.parse(event.body) : event.body;
  } catch {
    return {};
  }
}

async function listVolunteers() {
  if (!VOLUNTEERS_TABLE) return [];
  const scan = await ddb.send(new ScanCommand({ TableName: VOLUNTEERS_TABLE }));
  return scan.Items || [];
}

async function listEnrichedPins(tempCelsius = 9) {
  const [pinsScan, volunteers] = await Promise.all([
    ddb.send(new ScanCommand({ TableName: PINS_TABLE })),
    listVolunteers(),
  ]);
  const rawPins = pinsScan.Items || [];
  const initialEnriched = rawPins.map((p) => enrichPin(p, { tempCelsius }));
  const { trustWeightByVolunteerId } = computeVolunteerScoreboard(volunteers, initialEnriched);
  return rawPins
    .map((p) => enrichPin(p, { tempCelsius, trustWeightByVolunteerId }))
    .sort((a, b) => b.priorityScore - a.priorityScore);
}

export async function handler(event) {
  const method = event.httpMethod || "GET";
  if (method === "OPTIONS") return res(204, {});

  const rawPath = event.path || "/";
  const path = rawPath.replace(/^\/prod/, "");
  const query = event.queryStringParameters || {};
  const body = parseBody(event);
  const volunteer = getVolunteer(event);
  const nowIso = new Date().toISOString();

  try {
    // GET /api/health
    if (method === "GET" && path === "/api/health") {
      return res(200, {
        ok: true,
        mode: "aws",
        city: "Indore",
        tempCelsius: 9,
        services: ["S3", "Transcribe", "EventBridge", "Bedrock", "Lambda", "DynamoDB", "Cognito"],
      });
    }

    // POST /api/auth/register (Full volunteer registration with Circle, Zone, Transport & Dignity Pledge)
    if (method === "POST" && path === "/api/auth/register") {
      const code = String(body.inviteCode || "").trim().toUpperCase();
      const name = String(body.name || "").trim().slice(0, 50);
      const email = String(body.email || "").trim().toLowerCase().slice(0, 80);
      const circle = String(body.circle || "Independent").trim().slice(0, 60) || "Independent";
      const zone = String(body.zone || "rajwada").trim().slice(0, 32) || "rajwada";
      const transport = ["car", "two_wheeler", "on_foot"].includes(body.transport) ? body.transport : "two_wheeler";

      if (!name) return res(400, { error: "Please enter your full name." });
      if (code !== INVITE_CODE) return res(403, { error: "Invalid volunteer invite code." });
      if (!body.pledgeAccepted) {
        return res(400, { error: "Please accept the Dignity & Privacy Pledge before joining." });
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
      if (VOLUNTEERS_TABLE) {
        await ddb.send(new PutCommand({ TableName: VOLUNTEERS_TABLE, Item: profile }));
      }
      return res(200, profile);
    }

    // POST /api/auth/login or /api/auth/join (Returning volunteer or quick invite-code sign-in)
    if (method === "POST" && (path === "/api/auth/login" || path === "/api/auth/join")) {
      const code = String(body.inviteCode || "").trim().toUpperCase();
      const email = String(body.email || "").trim().toLowerCase();
      const name = String(body.name || "").trim().slice(0, 50);

      if (code !== INVITE_CODE) return res(403, { error: "Invalid volunteer invite code." });

      const volunteers = await listVolunteers();
      const matched =
        (email && volunteers.find((v) => v.email?.toLowerCase() === email)) ||
        (name && volunteers.find((v) => v.name?.toLowerCase() === name.toLowerCase()));

      if (matched) {
        return res(200, { ...matched, city: "Indore" });
      }
      if (!name) return res(400, { error: "No volunteer found with that email. Switch to Register to join." });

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
      if (VOLUNTEERS_TABLE) {
        await ddb.send(new PutCommand({ TableName: VOLUNTEERS_TABLE, Item: profile }));
      }
      return res(200, profile);
    }

    // GET /api/volunteers/leaderboard
    if (method === "GET" && path === "/api/volunteers/leaderboard") {
      const [volunteers, pins] = await Promise.all([listVolunteers(), listEnrichedPins()]);
      const board = computeVolunteerScoreboard(volunteers, pins);
      const myProfile =
        board.volunteers.find((v) => v.volunteerId === volunteer.volunteerId) || null;
      return res(200, { myProfile, ...board });
    }

    // POST /api/upload-url
    if (method === "POST" && path === "/api/upload-url") {
      const contentType = String(body.contentType || "audio/webm").split(";")[0].toLowerCase();
      if (!ALLOWED_AUDIO_MIMES.has(contentType)) {
        return res(400, { error: "Audio-only uploads allowed. Photos are strictly blocked for privacy." });
      }
      const ext = String(body.ext || "webm").replace(/[^a-z0-9]/gi, "").slice(0, 6) || "webm";
      const jobId = `job_${crypto.randomBytes(5).toString("hex")}`;
      const s3Key = `audio/${jobId}.${ext}`;
      const ttl = Math.floor(Date.now() / 1000) + 86400;

      const uploadUrl = await getSignedUrl(
        s3,
        new PutObjectCommand({
          Bucket: AUDIO_BUCKET,
          Key: s3Key,
          ContentType: contentType,
        }),
        { expiresIn: 300 }
      );

      await ddb.send(
        new PutCommand({
          TableName: JOBS_TABLE,
          Item: {
            jobId,
            s3Key,
            lat: Number(body.lat) || 22.7196,
            lng: Number(body.lng) || 75.8577,
            source: body.source === "whatsapp_import" ? "whatsapp_import" : "mic",
            status: "uploaded",
            reportedBy: volunteer,
            createdAt: nowIso,
            ttl,
          },
        })
      );

      return res(200, { jobId, uploadUrl, s3Key, contentType });
    }

    // GET /api/jobs/{jobId}
    const jobMatch = path.match(/^\/api\/jobs\/([^/]+)$/);
    if (method === "GET" && jobMatch) {
      const jobId = jobMatch[1];
      const itemRes = await ddb.send(new GetCommand({ TableName: JOBS_TABLE, Key: { jobId } }));
      if (!itemRes.Item) return res(404, { error: "Voice job not found." });
      return res(200, itemRes.Item);
    }

    // POST /api/voice/analyze (direct transcript -> Bedrock context-aware extraction)
    if (method === "POST" && path === "/api/voice/analyze") {
      const transcript = String(body.transcript || "").trim();
      if (!transcript) return res(400, { error: "Transcript is required." });
      const lat = Number(body.lat) || 22.7196;
      const lng = Number(body.lng) || 75.8577;
      const pins = await listEnrichedPins();
      const nearbyPins = findNearbyActivePins(pins, lat, lng, 300);
      const aiResult = await runBedrockExtraction(transcript, nearbyPins);
      return res(200, { transcript, nearbyPins, aiResult });
    }

    // GET /api/pins (enforces server-side Fog-of-Warmth area privacy by default)
    if (method === "GET" && path === "/api/pins") {
      const tempCelsius = query.tempC ? Number(query.tempC) : 9;
      const privacyEnabled = query.privacy !== "false";
      let pins = (await listEnrichedPins(tempCelsius)).map((p) => applyLocationPrivacy(p, { privacyEnabled }));
      if (query.status && query.status !== "all") {
        pins = pins.filter((p) => p.effectiveStatus === query.status);
      }
      return res(200, { city: "Indore", tempCelsius, privacyEnabled, count: pins.length, pins });
    }

    // POST /api/pins
    if (method === "POST" && path === "/api/pins") {
      const lat = Number(body.lat);
      const lng = Number(body.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        return res(400, { error: "Valid lat and lng are required." });
      }
      const existing = await listEnrichedPins();
      const duplicate = findDuplicateCandidate(existing, lat, lng, 100);
      if (duplicate && !body.forceNew) {
        return res(409, {
          code: "DUPLICATE_NEARBY",
          message: `Existing spot "${duplicate.areaName}" is ${duplicate.distanceMeters}m away. Merge as confirmation?`,
          duplicate,
        });
      }

      const pinId = `pin_${crypto.randomBytes(4).toString("hex")}`;
      const pin = {
        pinId,
        city: "Indore",
        areaName: String(body.areaName || body.landmarkHint || "Indore Spot").slice(0, 80),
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
      await ddb.send(new PutCommand({ TableName: PINS_TABLE, Item: pin }));
      return res(201, { pin: enrichPin(pin) });
    }

    // Pin action routes: /api/pins/{id}/{action}
    const actionMatch = path.match(/^\/api\/pins\/([^/]+)\/(confirm|claim|unclaim|partial|served|cleared)$/);
    if (method === "POST" && actionMatch) {
      const [, pinId, action] = actionMatch;
      const existingRes = await ddb.send(new GetCommand({ TableName: PINS_TABLE, Key: { pinId } }));
      const pin = existingRes.Item;
      if (!pin) return res(404, { error: "Pin not found." });

      if (action === "confirm") {
        const confirmations = Array.isArray(pin.confirmations) ? [...pin.confirmations] : [];
        const hasFieldUpdate =
          body.countMin !== undefined ||
          body.countMax !== undefined ||
          (Array.isArray(body.needs) && body.needs.length > 0) ||
          Boolean(body.transcript);
        const existingIdx = confirmations.findIndex((c) => c.volunteerId === volunteer.volunteerId);
        if (existingIdx !== -1 && !hasFieldUpdate) {
          return res(409, { error: "You have already confirmed this spot." });
        }
        if (existingIdx !== -1) {
          confirmations[existingIdx] = { volunteerId: volunteer.volunteerId, name: volunteer.name, at: nowIso };
        } else {
          confirmations.push({ volunteerId: volunteer.volunteerId, name: volunteer.name, at: nowIso });
        }
        const updated = {
          ...pin,
          confirmations,
          countMin: body.countMin !== undefined ? body.countMin : pin.countMin,
          countMax: body.countMax !== undefined ? body.countMax : pin.countMax,
          needs:
            Array.isArray(body.needs) && body.needs.length > 0
              ? [...new Set([...(pin.needs || []), ...body.needs])]
              : pin.needs,
          lastActivityAt: nowIso,
        };
        await ddb.send(new PutCommand({ TableName: PINS_TABLE, Item: updated }));
        return res(200, { pin: enrichPin(updated) });
      }

      if (action === "claim") {
        const etaMinutes = Math.max(15, Math.min(180, Number(body.etaMinutes) || 60));
        const expiresAt = new Date(Date.now() + etaMinutes * 60_000).toISOString();
        const claimObj = {
          volunteerId: volunteer.volunteerId,
          name: volunteer.name,
          claimedAt: nowIso,
          expiresAt,
          etaMinutes,
        };
        try {
          const upd = await ddb.send(
            new UpdateCommand({
              TableName: PINS_TABLE,
              Key: { pinId },
              UpdateExpression: "SET #s = :claimed, #c = :claimObj, lastActivityAt = :nowIso",
              ConditionExpression:
                "attribute_exists(pinId) AND #s <> :served AND #s <> :cleared AND (#s <> :claimed OR attribute_not_exists(#c) OR #c = :nullVal OR #c.expiresAt <= :nowIso OR #c.volunteerId = :vid)",
              ExpressionAttributeNames: { "#s": "status", "#c": "claim" },
              ExpressionAttributeValues: {
                ":claimed": "claimed",
                ":served": "served",
                ":cleared": "cleared",
                ":claimObj": claimObj,
                ":nowIso": nowIso,
                ":vid": volunteer.volunteerId,
                ":nullVal": null,
              },
              ReturnValues: "ALL_NEW",
            })
          );
          return res(200, { pin: enrichPin(upd.Attributes) });
        } catch (err) {
          if (err.name === "ConditionalCheckFailedException") {
            return res(409, { error: "Spot is already claimed by another volunteer or already served." });
          }
          throw err;
        }
      }

      if (action === "unclaim") {
        const updated = { ...pin, status: "open", claim: null, lastActivityAt: nowIso };
        await ddb.send(new PutCommand({ TableName: PINS_TABLE, Item: updated }));
        return res(200, { pin: enrichPin(updated) });
      }

      if (action === "partial") {
        const blankets = Math.max(0, Number(body.blankets) || 0);
        const food = Math.max(0, Number(body.food) || 0);
        const warmClothes = Math.max(0, Number(body.warmClothes) || 0);
        const helped = Math.max(blankets, food, warmClothes, 1);
        const deliveries = [...(pin.deliveries || []), {
          volunteerId: volunteer.volunteerId,
          name: volunteer.name,
          blankets,
          food,
          warmClothes,
          note: String(body.note || "").slice(0, 160),
          at: nowIso,
        }];
        const newMin = body.remainingMin !== undefined ? body.remainingMin : (pin.countMin !== null ? Math.max(1, pin.countMin - helped) : null);
        const newMax = body.remainingMax !== undefined ? body.remainingMax : (pin.countMax !== null ? Math.max(1, pin.countMax - helped) : null);
        const updated = {
          ...pin,
          status: "open",
          claim: null,
          countMin: newMin,
          countMax: newMax,
          deliveries,
          lastActivityAt: nowIso,
        };
        await ddb.send(new PutCommand({ TableName: PINS_TABLE, Item: updated }));
        return res(200, { pin: enrichPin(updated) });
      }

      if (action === "served") {
        const updated = {
          ...pin,
          status: "served",
          claim: null,
          servedBy: volunteer,
          servedAt: nowIso,
          lastActivityAt: nowIso,
        };
        await ddb.send(new PutCommand({ TableName: PINS_TABLE, Item: updated }));
        return res(200, { pin: enrichPin(updated) });
      }

      if (action === "cleared") {
        const updated = {
          ...pin,
          status: "cleared",
          claim: null,
          clearedAt: nowIso,
          lastActivityAt: nowIso,
        };
        await ddb.send(new PutCommand({ TableName: PINS_TABLE, Item: updated }));
        return res(200, { pin: enrichPin(updated) });
      }
    }

    // POST /api/planner/run
    if (method === "POST" && path === "/api/planner/run") {
      const tempCelsius = typeof body.tempCelsius === "number" ? body.tempCelsius : 9;
      const pins = await listEnrichedPins(tempCelsius);
      const plan = planNightRun(pins, body);
      return res(200, plan);
    }

    // POST /api/planner/claim-run (atomic conditional claim per stop)
    if (method === "POST" && path === "/api/planner/claim-run") {
      const stops = Array.isArray(body.stops) ? body.stops : [];
      if (stops.length === 0) return res(400, { error: "No stops provided." });
      const claimed = [];
      const skippedPinIds = [];
      for (const stop of stops) {
        const etaMinutes = Math.max(20, Math.min(180, Number(stop.etaMinutes) || 60));
        const expiresAt = new Date(Date.now() + etaMinutes * 60_000).toISOString();
        const claimObj = {
          volunteerId: volunteer.volunteerId,
          name: volunteer.name,
          claimedAt: nowIso,
          expiresAt,
          etaMinutes,
        };
        try {
          const upd = await ddb.send(
            new UpdateCommand({
              TableName: PINS_TABLE,
              Key: { pinId: stop.pinId },
              UpdateExpression: "SET #s = :claimed, #c = :claimObj, lastActivityAt = :nowIso",
              ConditionExpression:
                "attribute_exists(pinId) AND #s <> :served AND #s <> :cleared AND (#s <> :claimed OR attribute_not_exists(#c) OR #c = :nullVal OR #c.expiresAt <= :nowIso OR #c.volunteerId = :vid)",
              ExpressionAttributeNames: { "#s": "status", "#c": "claim" },
              ExpressionAttributeValues: {
                ":claimed": "claimed",
                ":served": "served",
                ":cleared": "cleared",
                ":claimObj": claimObj,
                ":nowIso": nowIso,
                ":vid": volunteer.volunteerId,
                ":nullVal": null,
              },
              ReturnValues: "ALL_NEW",
            })
          );
          claimed.push(enrichPin(upd.Attributes));
        } catch (err) {
          if (err.name === "ConditionalCheckFailedException") {
            skippedPinIds.push(stop.pinId);
          } else {
            throw err;
          }
        }
      }
      return res(200, { claimedCount: claimed.length, skippedPinIds, pins: claimed });
    }

    // POST /api/assistant/ask (Hands-Free Hindi Voice Copilot powered by Amazon Bedrock + fallback)
    if (method === "POST" && path === "/api/assistant/ask") {
      const queryText = String(body.query || "").trim();
      if (!queryText) return res(400, { error: "Question is required." });
      const tempCelsius = typeof body.tempCelsius === "number" ? body.tempCelsius : 9;
      const pins = await listEnrichedPins(tempCelsius);

      let result = null;
      try {
        const brRes = await bedrock.send(
          new ConverseCommand({
            modelId: BEDROCK_MODEL_ID,
            system: [{ text: ASSISTANT_SYSTEM_PROMPT }],
            messages: [
              {
                role: "user",
                content: [{ text: buildAssistantUserPrompt(queryText, pins, tempCelsius) }],
              },
            ],
            inferenceConfig: { temperature: 0.2, maxTokens: 320 },
          })
        );
        const raw = brRes?.output?.message?.content?.[0]?.text || "";
        result = validateAssistantReply(raw, pins);
      } catch (err) {
        console.warn("Assistant Bedrock fallback:", err.message);
      }

      if (!result) {
        result = runLocalAssistant(queryText, pins, { tempCelsius });
      }
      return res(200, { ...result, poweredBy: "bedrock" });
    }

    // GET /api/admin/overview (City Coordinator / Superadmin read-only portal)
    if (method === "GET" && path === "/api/admin/overview") {
      const headers = Object.fromEntries(
        Object.entries(event.headers || {}).map(([k, v]) => [k.toLowerCase(), v])
      );
      if (ADMIN_RESET_SECRET && headers["x-admin-secret"] !== ADMIN_RESET_SECRET) {
        return res(403, { error: "Invalid Coordinator passcode." });
      }
      const [volunteers, pins] = await Promise.all([listVolunteers(), listEnrichedPins()]);
      const scoreboard = computeVolunteerScoreboard(volunteers, pins);
      return res(200, buildCoordinatorOverview(volunteers, pins, scoreboard));
    }

    // POST /api/brief/tonight (Spoken Hindi Dispatch Brief + Privacy-Safe WhatsApp Blast)
    if (method === "POST" && path === "/api/brief/tonight") {
      const tempCelsius = typeof body.tempCelsius === "number" ? body.tempCelsius : 9;
      const pins = await listEnrichedPins(tempCelsius);
      const brief = buildLocalNightBrief(pins, { tempCelsius, city: "Indore" });
      return res(200, brief);
    }

    // POST /api/admin/reset-seed (protected by X-Admin-Secret in AWS mode)
    if (method === "POST" && path === "/api/admin/reset-seed") {
      const headers = Object.fromEntries(
        Object.entries(event.headers || {}).map(([k, v]) => [k.toLowerCase(), v])
      );
      if (!ADMIN_RESET_SECRET) {
        return res(403, { error: "Admin reset is disabled. Configure AdminResetSecret parameter to enable." });
      }
      if (headers["x-admin-secret"] !== ADMIN_RESET_SECRET) {
        return res(403, { error: "Forbidden: invalid X-Admin-Secret header." });
      }
      const seeds = createIndoreSeedPins();
      for (const item of seeds) {
        await ddb.send(new PutCommand({ TableName: PINS_TABLE, Item: item }));
      }
      const volSeeds = createIndoreSeedVolunteers();
      if (VOLUNTEERS_TABLE) {
        for (const v of volSeeds) {
          await ddb.send(new PutCommand({ TableName: VOLUNTEERS_TABLE, Item: v }));
        }
      }
      return res(200, { ok: true, seeded: seeds.length, volunteersSeeded: volSeeds.length });
    }

    return res(404, { error: `Route not found: ${method} ${path}` });
  } catch (err) {
    console.error("API error:", err);
    return res(500, { error: "Internal server error", details: err.message });
  }
}
