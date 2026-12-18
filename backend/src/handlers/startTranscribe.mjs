/**
 * AWS Lambda: Triggered by S3 ObjectCreated on audio/{jobId}.{ext}.
 * Starts an asynchronous Amazon Transcribe job (Hindi/Hinglish).
 */

import { TranscribeClient, StartTranscriptionJobCommand } from "@aws-sdk/client-transcribe";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, UpdateCommand } from "@aws-sdk/lib-dynamodb";

const transcribe = new TranscribeClient({});
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const JOBS_TABLE = process.env.JOBS_TABLE;
const TRANSCRIBE_MODE = process.env.TRANSCRIBE_MODE || "multi";

const FORMAT_MAP = {
  webm: "webm",
  ogg: "ogg",
  opus: "ogg",
  mp3: "mp3",
  mp4: "mp4",
  m4a: "mp4",
  wav: "wav",
  flac: "flac",
};

export async function handler(event) {
  for (const record of event.Records || []) {
    const bucket = record.s3.bucket.name;
    const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, " "));
    const filename = key.split("/").pop() || "";
    const [jobId, rawExt = "webm"] = filename.split(".");
    if (!jobId) continue;

    const mediaFormat = FORMAT_MAP[rawExt.toLowerCase()] || "webm";
    const transcriptionJobName = `awaaz-${jobId}`;
    const mediaUri = `s3://${bucket}/${key}`;

    const commandInput = {
      TranscriptionJobName: transcriptionJobName,
      Media: { MediaFileUri: mediaUri },
      MediaFormat: mediaFormat,
    };

    if (TRANSCRIBE_MODE === "hi-IN") {
      commandInput.LanguageCode = "hi-IN";
    } else {
      commandInput.IdentifyMultipleLanguages = true;
      commandInput.LanguageOptions = ["hi-IN", "en-IN"];
    }

    try {
      await transcribe.send(new StartTranscriptionJobCommand(commandInput));
      await ddb.send(
        new UpdateCommand({
          TableName: JOBS_TABLE,
          Key: { jobId },
          UpdateExpression: "SET #s = :status, transcribeJobName = :tname, updatedAt = :now",
          ExpressionAttributeNames: { "#s": "status" },
          ExpressionAttributeValues: {
            ":status": "transcribing",
            ":tname": transcriptionJobName,
            ":now": new Date().toISOString(),
          },
        })
      );
    } catch (err) {
      console.error("Failed to start Transcribe job:", jobId, err);
      await ddb.send(
        new UpdateCommand({
          TableName: JOBS_TABLE,
          Key: { jobId },
          UpdateExpression: "SET #s = :status, errorMessage = :err, updatedAt = :now",
          ExpressionAttributeNames: { "#s": "status" },
          ExpressionAttributeValues: {
            ":status": "failed",
            ":err": err.message,
            ":now": new Date().toISOString(),
          },
        })
      );
    }
  }
}
