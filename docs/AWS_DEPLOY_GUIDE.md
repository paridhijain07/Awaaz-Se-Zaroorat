# AWS Deployment Guide — Awaaz Se Zaroorat

Deploy the full serverless stack (**API Gateway + Lambda + S3 + Amazon Transcribe + EventBridge + Amazon Bedrock + DynamoDB + Cognito**) and host the mobile web app on **AWS Amplify**.

---

## Fastest Way: 100% In-Browser with AWS CloudShell (Zero Local Installs!)

You do **not** need to install AWS CLI, SAM CLI, or configure access keys on your laptop:

1. Log into **AWS Console** in your browser and select **`ap-south-1` (Mumbai)** (top-right).
2. Verify **Amazon Bedrock** works once: open **Bedrock → Playgrounds → Chat**, pick **Amazon Nova Lite (`amazon.nova-lite-v1:0`)**, and send 1 test message.
3. Click the **`>_` CloudShell** icon in the top-right toolbar of AWS Console (free Linux terminal already logged into your AWS account with `git`, `aws`, and `sam` ready).
4. Paste and run these commands in CloudShell:
   ```bash
   git clone https://github.com/paridhijain07/Awaaz-Se-Zaroorat.git
   cd Awaaz-Se-Zaroorat/backend
   npm install
   sam build
   sam deploy --guided
   ```
   *(If CloudShell doesn't have Node 20 or SAM pre-installed in your region, run `pip3 install --user aws-sam-cli` once.)*
5. Copy **`ApiBaseUrl`** from the deploy output and seed live DynamoDB right from CloudShell (using the `AdminResetSecret` you chose during `sam deploy --guided`):
   ```bash
   curl -X POST -H "X-Admin-Secret: <your-admin-secret>" "<ApiBaseUrl>/api/admin/reset-seed"
   ```
6. Open **AWS Amplify** in the browser (Section 5 below), connect **`paridhijain07/Awaaz-Se-Zaroorat`**, set monorepo root `frontend` and `VITE_API_BASE_URL=<ApiBaseUrl>`, and click **Deploy**!

---

## Local Laptop Setup (Optional Alternative to CloudShell)

1. **AWS Account** + **AWS Builder Center student profile** (required for Winter Hacks).
2. **Region:** Use **`ap-south-1` (Mumbai)** (lowest latency for Indore) or **`us-east-1` (N. Virginia)** if a Bedrock model isn't enabled yet in Mumbai.
3. **Install CLI tools (Windows PowerShell):**
   ```powershell
   winget install Amazon.AWSCLI
   winget install Amazon.SAM-CLI
   ```
   *(Close & reopen PowerShell after installing so `aws` and `sam` are in PATH.)*
4. **Configure AWS credentials:**
   - In AWS Console → **IAM → Users → Create user** (or use your IAM Identity Center / Access Key) with deployment permissions.
   - Run:
     ```powershell
     aws configure
     # AWS Access Key ID: <your-key>
     # AWS Secret Access Key: <your-secret>
     # Default region name: ap-south-1
     # Default output format: json
     ```
   - Verify:
     ```powershell
     aws sts get-caller-identity
     ```

---

## 2. Enable Amazon Bedrock Model Access (2 Mins)

1. Open **AWS Console → Amazon Bedrock** (make sure the top-right region matches your deploy region, e.g., `ap-south-1`).
2. Open **Playgrounds → Chat / Text** and select **Amazon Nova Lite (`amazon.nova-lite-v1:0`)** (or **Claude 3.5 Haiku**).
3. Send one test message (`"Reply with {\"ok\":true}"`). *(AWS now auto-enables serverless foundation models on first invocation, or prompts for quick one-click agreement for Anthropic models.)*
4. Note the exact **Model ID** that succeeded — we pass it to `sam deploy` as `BedrockModelId`.

---

## 3. Deploy the Backend with AWS SAM (5 Mins)

```powershell
cd "e:\Awaz Se Zarurat\backend"
npm install
sam build
sam deploy --guided
```

Use these answers during `sam deploy --guided`:

| Prompt | Recommended Value |
|---|---|
| Stack Name | `awaaz-se-zaroorat` |
| AWS Region | `ap-south-1` |
| Parameter `BedrockModelId` | `amazon.nova-lite-v1:0` *(or your verified model ID)* |
| Parameter `TranscribeMode` | `multi` *(uses `hi-IN` + `en-IN`; switch to `hi-IN` if Hinglish audio works better)* |
| Parameter `VolunteerInviteCode` | `INDORE2026` |
| Parameter `AdminResetSecret` | Choose a strong secret (e.g., `demo-reset-9482`) for seeding DynamoDB; leave blank to disable remote reset |
| Parameter `AllowedOrigin` | `*` *(tighten to your Amplify URL later)* |
| Confirm changes before deploy | `Y` |
| Allow SAM CLI IAM role creation | `Y` |
| `ApiFunction` has no auth — okay? | `Y` |
| Save arguments to `samconfig.toml` | `Y` *(note: `samconfig.toml` is already `.gitignore`d)* |

When deploy finishes, copy **`ApiBaseUrl`** from the SAM Outputs, e.g.:
```text
https://abc123xyz.execute-api.ap-south-1.amazonaws.com/prod
```

---

## 4. Seed Indore Pins & Smoke-Test Live AWS Backend

Replace `<API_BASE_URL>` with your SAM output URL:

```powershell
# 1. Health check (confirm mode: "aws")
Invoke-RestMethod "<API_BASE_URL>/api/health"

# 2. Seed all 11 Indore winter-night pins into live DynamoDB
Invoke-RestMethod -Method Post -Headers @{ "X-Admin-Secret" = "<your-admin-secret>" } -Uri "<API_BASE_URL>/api/admin/reset-seed"

# 3. Verify live Amazon Bedrock extraction on Hinglish
Invoke-RestMethod -Method Post -Uri "<API_BASE_URL>/api/voice/analyze" `
  -ContentType "application/json" `
  -Body '{"transcript":"Bhawarkua square wale spot pe 2 kambal de diye, abhi 3-4 log aur bache hain","lat":22.6924,"lng":75.8678}'
```

---

## 5. Deploy Frontend on AWS Amplify (HTTPS for Mobile Mic!)

1. Open **AWS Console → AWS Amplify → Create new app → GitHub**.
2. Authorize GitHub and pick repository **`paridhijain07/Awaaz-Se-Zaroorat`**, branch **`main`**.
3. Check **"My app is a monorepo"** and set **Monorepo root directory** to:
   ```text
   frontend
   ```
4. Verify build settings:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
5. Under **Advanced settings → Environment variables**, add:
   - Key: `VITE_API_BASE_URL`
   - Value: `https://<your-api-id>.execute-api.ap-south-1.amazonaws.com/prod` *(no trailing slash!)*
6. Click **Save and deploy** (~2–3 minutes).

Once live, Amplify gives you an **HTTPS URL** like `https://main.d1234abcd.amplifyapp.com` — open it on a real phone to test live microphone recording + WhatsApp `.ogg` voice note upload straight into S3 → Transcribe → EventBridge → Bedrock → DynamoDB!

---

## 6. Live Phone End-to-End Verification Checklist

- [ ] Open Amplify HTTPS URL on a phone → enter name + `INDORE2026`.
- [ ] Click `•••` → **AWS Architecture** → confirm runtime badge reads **`AWS`**.
- [ ] Tap **Speak Report** → record a real 10-second Hindi/Hinglish clip → wait for Transcribe + Bedrock (~20–45s on live AWS) → verify structured JSON in Review Card → save to DynamoDB.
- [ ] Upload a forwarded WhatsApp `.ogg` voice note near an existing pin → confirm Context AI detects the nearby pin within 300 m.
- [ ] Test **Fog of Warmth** unlock (Claim a pin → exact landmark + Google Maps unlocks) and **My Trunk** → **Open Multi-Stop Route in Google Maps**.
- [ ] Test **Night Brief** → play Hindi briefing + copy WhatsApp group message.

---

## 7. Teardown After Hackathon (Avoid Any Ongoing Costs)

Everything uses serverless pay-per-use / Free Tier (S3 audio auto-deletes in 24h, DynamoDB is on-demand, Lambda scales to zero), so cost during the hackathon is typically under \$1–\$2. After judging completes, you can clean up cleanly with:

```powershell
# Empty S3 bucket first if needed, then delete SAM stack:
sam delete --stack-name awaaz-se-zaroorat
```
