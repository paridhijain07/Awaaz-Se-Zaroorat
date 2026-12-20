const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

function apiUrl(path) {
  return `${API_BASE}${path}`;
}

function getHeaders(volunteer, extra = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...extra,
  };
  if (volunteer?.volunteerId) headers["X-Volunteer-Id"] = volunteer.volunteerId;
  if (volunteer?.name) headers["X-Volunteer-Name"] = volunteer.name;
  return headers;
}

async function handleJson(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || data.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export async function getHealth() {
  return handleJson(await fetch(apiUrl("/api/health")));
}

export async function registerVolunteer(payload) {
  return handleJson(
    await fetch(apiUrl("/api/auth/register"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
  );
}

export async function loginVolunteer(payload) {
  return handleJson(
    await fetch(apiUrl("/api/auth/login"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
  );
}

export async function fetchLeaderboard(volunteer) {
  return handleJson(
    await fetch(apiUrl("/api/volunteers/leaderboard"), {
      headers: getHeaders(volunteer),
    })
  );
}

export async function joinVolunteer(name, inviteCode) {
  return handleJson(
    await fetch(apiUrl("/api/auth/join"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, inviteCode }),
    })
  );
}

export async function fetchPins(volunteer, { status = "all", tempC = 9, privacy = true } = {}) {
  const qs = new URLSearchParams({ status, tempC: String(tempC), privacy: String(privacy) });
  return handleJson(
    await fetch(apiUrl(`/api/pins?${qs.toString()}`), {
      headers: getHeaders(volunteer),
    })
  );
}

export async function createPin(volunteer, payload) {
  return handleJson(
    await fetch(apiUrl("/api/pins"), {
      method: "POST",
      headers: getHeaders(volunteer),
      body: JSON.stringify(payload),
    })
  );
}

export async function confirmPin(volunteer, pinId, payload = {}) {
  return handleJson(
    await fetch(apiUrl(`/api/pins/${pinId}/confirm`), {
      method: "POST",
      headers: getHeaders(volunteer),
      body: JSON.stringify(payload),
    })
  );
}

export async function claimPin(volunteer, pinId, etaMinutes = 60) {
  return handleJson(
    await fetch(apiUrl(`/api/pins/${pinId}/claim`), {
      method: "POST",
      headers: getHeaders(volunteer),
      body: JSON.stringify({ etaMinutes }),
    })
  );
}

export async function unclaimPin(volunteer, pinId) {
  return handleJson(
    await fetch(apiUrl(`/api/pins/${pinId}/unclaim`), {
      method: "POST",
      headers: getHeaders(volunteer),
      body: JSON.stringify({}),
    })
  );
}

export async function partialDeliverPin(volunteer, pinId, payload) {
  return handleJson(
    await fetch(apiUrl(`/api/pins/${pinId}/partial`), {
      method: "POST",
      headers: getHeaders(volunteer),
      body: JSON.stringify(payload),
    })
  );
}

export async function markPinServed(volunteer, pinId) {
  return handleJson(
    await fetch(apiUrl(`/api/pins/${pinId}/served`), {
      method: "POST",
      headers: getHeaders(volunteer),
      body: JSON.stringify({}),
    })
  );
}

export async function markPinCleared(volunteer, pinId) {
  return handleJson(
    await fetch(apiUrl(`/api/pins/${pinId}/cleared`), {
      method: "POST",
      headers: getHeaders(volunteer),
      body: JSON.stringify({}),
    })
  );
}

export async function uploadVoiceNote(volunteer, { blob, contentType, ext, lat, lng, source, transcriptHint, fileName }) {
  const cleanType = String(contentType || "audio/webm").split(";")[0].toLowerCase();
  const { jobId, uploadUrl, contentType: signedContentType } = await handleJson(
    await fetch(apiUrl("/api/upload-url"), {
      method: "POST",
      headers: getHeaders(volunteer),
      body: JSON.stringify({ contentType: cleanType, ext, lat, lng, source, transcriptHint, fileName }),
    })
  );

  const putUrl = uploadUrl.startsWith("http") ? uploadUrl : apiUrl(uploadUrl);
  const putRes = await fetch(putUrl, {
    method: "PUT",
    headers: { "Content-Type": signedContentType || cleanType },
    body: blob,
  });

  if (!putRes.ok) {
    throw new Error("Audio upload failed. Please try again.");
  }

  return { jobId };
}

export async function pollVoiceJob(volunteer, jobId) {
  return handleJson(
    await fetch(apiUrl(`/api/jobs/${jobId}`), {
      headers: getHeaders(volunteer),
    })
  );
}

export async function analyzeTranscript(volunteer, { transcript, lat, lng }) {
  return handleJson(
    await fetch(apiUrl("/api/voice/analyze"), {
      method: "POST",
      headers: getHeaders(volunteer),
      body: JSON.stringify({ transcript, lat, lng }),
    })
  );
}

export async function requestNightRunPlan(volunteer, payload) {
  return handleJson(
    await fetch(apiUrl("/api/planner/run"), {
      method: "POST",
      headers: getHeaders(volunteer),
      body: JSON.stringify(payload),
    })
  );
}

export async function claimNightRun(volunteer, stops) {
  return handleJson(
    await fetch(apiUrl("/api/planner/claim-run"), {
      method: "POST",
      headers: getHeaders(volunteer),
      body: JSON.stringify({ stops }),
    })
  );
}

export async function askVoiceAssistant(volunteer, { query, tempCelsius = 9 }) {
  return handleJson(
    await fetch(apiUrl("/api/assistant/ask"), {
      method: "POST",
      headers: getHeaders(volunteer),
      body: JSON.stringify({ query, tempCelsius }),
    })
  );
}

export async function fetchCoordinatorOverview(volunteer, adminSecret = "") {
  return handleJson(
    await fetch(apiUrl("/api/admin/overview"), {
      headers: getHeaders(volunteer, adminSecret ? { "X-Admin-Secret": adminSecret } : {}),
    })
  );
}

export async function fetchTonightBrief(volunteer, { tempCelsius = 9 } = {}) {
  return handleJson(
    await fetch(apiUrl("/api/brief/tonight"), {
      method: "POST",
      headers: getHeaders(volunteer),
      body: JSON.stringify({ tempCelsius }),
    })
  );
}

export async function resetDemoSeed(volunteer) {
  return handleJson(
    await fetch(apiUrl("/api/admin/reset-seed"), {
      method: "POST",
      headers: getHeaders(volunteer),
      body: JSON.stringify({}),
    })
  );
}
