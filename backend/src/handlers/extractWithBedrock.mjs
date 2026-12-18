/**
 * AWS Lambda: Triggered by EventBridge when Amazon Transcribe finishes.
 * 1. Downloads transcript text.
 * 2. Fetches open/partial pins within 300m from DynamoDB.
 * 3. Invokes Amazon Bedrock Converse API with context-aware prompt.
 * 4. Strictly validates JSON (with never-block fallback) and saves to VoiceJobs.
 */

import { TranscribeClient, GetTranscriptionJobCommand } from "@aws-sdk/client-transcribe";
import { BedrockRuntimeClient, ConverseCommand } from "@aws-sdk/client-bedrock-runtime";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, ScanCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";

import { enrichPin } from "../core/confidence.mjs";
import { findNearbyActivePins } from "../core/haversine.mjs";
import { BEDROCK_SYSTEM_PROMPT, buildBedrockUserPrompt } from "../core/promptBuilder.mjs";
import { validateAiPayload, makeFallbackAiResult } from "../core/validator.mjs";

const transcribe = new TranscribeClient({});
const bedrock = new BedrockRuntimeClient({});
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const PINS_TABLE = process.env.PINS_TABLE;
const JOBS_TABLE = process.env.JOBS_TABLE;
const BEDROCK_MODEL_ID = process.env.BEDROCK_MODEL_ID || "amazon.nova-lite-v1:0";

export async function runBedrockExtraction(transcript, nearbyPins = []) {
  try {
    const response = await bedrock.send(
      new ConverseCommand({
        modelId: BEDROCK_MODEL_ID,
        system: [{ text: BEDROCK_SYSTEM_PROMPT }],
        messages: [
          {
            role: "user",
            content: [{ text: buildBedrockUserPrompt(transcript, nearbyPins) }],
          },
        ],
        inferenceConfig: {
          temperature: 0.1,
          maxTokens: 512,
        },
      })
    );

    const textOutput = response?.output?.message?.content?.[0]?.text || "";
    return validateAiPayload(textOutput, nearbyPins);
  } catch (err) {
    console.error("Bedrock invocation error:", err);
    return makeFallbackAiResult(`Bedrock unavailable: ${err.message}`);
  }
}

export async function handler(event) {
  const detail = event?.detail || {};
  const tJobName = detail.TranscriptionJobName || "";
  if (!tJobName.startsWith("awaaz-")) return;

  const jobId = tJobName.replace(/^awaaz-/, "");
  const status = detail.TranscriptionJobStatus;

  if (status === "FAILED") {
    await ddb.send(
      new UpdateCommand({
        TableName: JOBS_TABLE,
        Key: { jobId },
        UpdateExpression: "SET #s = :s, aiResult = :ai, updatedAt = :now",
        ExpressionAttributeNames: { "#s": "status" },
        ExpressionAttributeValues: {
          ":s": "ready",
          ":ai": makeFallbackAiResult("Transcription failed; please fill details manually."),
          ":now": new Date().toISOString(),
        },
      })
    );
    return;
  }

  const jobRes = await ddb.send(new GetCommand({ TableName: JOBS_TABLE, Key: { jobId } }));
  const job = jobRes.Item;
  if (!job) return;

  const tRes = await transcribe.send(new GetTranscriptionJobCommand({ TranscriptionJobName: tJobName }));
  const transcriptUri = tRes?.TranscriptionJob?.Transcript?.TranscriptFileUri;

  let transcript = "";
  if (transcriptUri) {
    const jsonRes = await fetch(transcriptUri);
    const jsonData = await jsonRes.json();
    transcript = jsonData?.results?.transcripts?.[0]?.transcript || "";
  }

  // Fetch nearby open pins within 300 m for context-aware Bedrock classification
  const pinsScan = await ddb.send(new ScanCommand({ TableName: PINS_TABLE }));
  const enriched = (pinsScan.Items || []).map((p) => enrichPin(p));
  const nearbyPins = findNearbyActivePins(enriched, job.lat, job.lng, 300);

  const aiResult = transcript.trim()
    ? await runBedrockExtraction(transcript, nearbyPins)
    : makeFallbackAiResult("Empty transcript detected; please enter details manually.");

  await ddb.send(
    new UpdateCommand({
      TableName: JOBS_TABLE,
      Key: { jobId },
      UpdateExpression: "SET #s = :s, transcript = :tr, aiResult = :ai, nearbyPins = :np, updatedAt = :now",
      ExpressionAttributeNames: { "#s": "status" },
      ExpressionAttributeValues: {
        ":s": "ready",
        ":tr": transcript,
        ":ai": aiResult,
        ":np": nearbyPins,
        ":now": new Date().toISOString(),
      },
    })
  );
}
