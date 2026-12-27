# VoiceBrief

VoiceBrief is an editorial meeting-audio workspace. It turns uploaded recordings or live browser recordings into speaker-diarized transcripts, quote-grounded decisions, and assignable action items inside shared team workspaces.

## Stack

- **Next.js 16 / React 19 / Tailwind CSS 4** — app shell, recording studio, and demo workspace.
- **Convex** — schema, realtime queries, file storage, RBAC-protected mutations, HTTP actions, and the local Better Auth component.
- **Better Auth** — email/password and OAuth sign-in, organizations, roles (`owner`, `admin`, `member`, `viewer`), sub-teams, invitations, sessions, and TOTP 2FA.
- **Resend (Convex component)** — durable, queued workspace invitation email with retries, batching, idempotency, and delivery webhooks.
- **Inngest** — durable submission and webhook-driven transcription/extraction pipeline.
- **AssemblyAI** — pre-recorded, speaker-diarized transcription pinned to `assemblyai-stt-3-7` and completed via authenticated webhooks.
- **Mastra** — `mastra/openai/gpt-6.2-sol` (Mastra Gateway) insight extraction validated with Zod schemas.

## Local setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Create the Next.js env file. Every variable is documented in [`.env.example`](./.env.example):

   ```bash
   cp .env.example .env.local
   ```

3. Link/start a Convex deployment (writes `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CONVEX_SITE_URL`, and `CONVEX_DEPLOYMENT`). Leave it running in its own terminal:

   ```bash
   npx convex dev
   ```

4. In another terminal, set the Convex-side environment variables (section 2 of `.env.example`):

   ```bash
   npx convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
   npx convex env set SITE_URL "http://localhost:3000"
   npx convex env set RESEND_API_KEY "re_..."
   npx convex env set RESEND_FROM_EMAIL "VoiceBrief <invites@your-verified-domain.com>"
   npx convex env set RESEND_WEBHOOK_SECRET "whsec_..."
   # Generate once, set it in Convex and use the same value for INTERNAL_API_SECRET in .env.local:
   export INTERNAL_API_SECRET="$(openssl rand -base64 32)"
   npx convex env set INTERNAL_API_SECRET "$INTERNAL_API_SECRET"
   ```

   `SITE_URL` is used for Better Auth trusted origins and the invitation acceptance link. When exposing the app through ngrok (`pnpm ngrok:start`, which tunnels port 3000), set `SITE_URL` in Convex and `APP_URL` in `.env.local` to that HTTPS ngrok URL so invite links and webhooks reach the app. `RESEND_FROM_EMAIL` must use a domain verified in Resend for delivery to real teammates; Resend's shared `onboarding@resend.dev` sender only delivers to your own Resend account address. Without a Convex account, `npx convex dev` can run an anonymous local deployment for development; create a cloud deployment when you are ready to deploy.

5. In Resend, add a webhook pointing to `https://<your-deployment>.convex.site/resend-webhook` (the Convex site URL from `NEXT_PUBLIC_CONVEX_SITE_URL`, plus `/resend-webhook`) with all `email.*` events enabled, then store its signing secret as `RESEND_WEBHOOK_SECRET` in Convex. This route is a Convex HTTP action, not a Next.js route: do not point Resend at the app’s ngrok/port 3000 URL. For an anonymous local Convex deployment, tunnel port 3211 (`npx ngrok http 3211`) and use that URL plus `/resend-webhook`.

6. Start the app and supporting services. The recommended way is `pnpm dev:all`, which uses [mprocs](https://github.com/Rundfunk/mprocs) to run Next.js, Convex dev, Inngest dev, and ngrok side by side in one terminal (configured in `mprocs.yaml`):

   ```bash
   # In .env.local, keep INNGEST_DEV=http://localhost:8290 while using the local Inngest dev server.
   pnpm dev:all

   # Or run individual processes in separate terminals:
   pnpm dev             # Next.js dev server (port 3000)
   pnpm convex:dev      # Convex functions/schema watcher
   pnpm inngest:start   # Inngest dev server on port 8290 (dashboard: http://localhost:8290)
   pnpm ngrok:start     # public HTTPS URL for port 3000
   ```

   VoiceBrief's local Inngest dev server uses port 8290 instead of the default 8288 so it does not collide with another project's Inngest server. Open `http://localhost:8290` for the VoiceBrief Inngest dashboard, and make sure the Next.js server is running on port 3000 so Inngest can reach `http://localhost:3000/api/inngest`.

   In mprocs, use `j`/`k` or the arrow keys to select a process, `C-a` to focus its output, `r` to restart it, `x` to stop it, and `q` to quit all processes.

   The AssemblyAI completion webhook is delivered to `<APP_URL>/api/webhooks/assemblyai`, so `APP_URL` must be publicly reachable (for example the ngrok URL) and `ASSEMBLYAI_WEBHOOK_SECRET` must be set. Set `OPENROUTER_API_KEY` for the default OpenRouter free-model fallback chain (`openrouter/nvidia/nemotron-3.5-super-vl:free`, `openrouter/z-ai/glm-5.3:free`, `openrouter/prime-intellect/intellect-4:free`). Without Convex or pipeline keys, `/` and `/demo` still render; live workspace pages show setup guidance.

## Workspace invitations

- Admins and owners invite from **Team & Security → Invitations**. The team console checks Convex configuration and disables sending until `RESEND_API_KEY` and `RESEND_FROM_EMAIL` are set.
- Better Auth's organization plugin creates the invitation, then its `sendInvitationEmail` hook enqueues a branded VoiceBrief email through the official Convex Resend component (`convex/emails.ts`, `convex/lib/invitationEmail.ts`, `convex/auth.ts`).
- The email links to `/accept-invitation?id=<invitationId>`. Unauthenticated recipients sign in or create an account and return to that page; signed-in recipients review, accept, or decline the invitation. Acceptance sets the newly joined workspace as active.
- Better Auth matches the signed-in account email to the invitation recipient. Delivery events from Resend are received at the Convex site’s `/resend-webhook` HTTP action and stored by the component for delivery/bounce troubleshooting (`email.sent`, `email.delivered`, bounces, complaints, etc.).

## Transcription pipeline

- Browser capture (`MediaRecorder`) and file uploads both store audio in Convex Storage, then dispatch `voicebrief/meeting.uploaded` to Inngest. Browser capture is a batch recording, not live streaming transcription.
- `processMeetingFunction` submits the Convex signed URL to AssemblyAI with `speech_models: ["assemblyai-stt-3-7"]`, `speaker_labels: true`, `language_detection: true`, and `disfluencies: false`, then stores the transcript ID on the meeting.
- AssemblyAI delivers completion to `${APP_URL}/api/webhooks/assemblyai` with the `x-voicebrief-webhook-secret` header. The route verifies the header, enqueues `voicebrief/assemblyai.completed`, and returns `2xx` immediately so delivery stays under AssemblyAI’s 10-second limit.
- `handleTranscriptionWebhookFunction` consumes that event, fetches the full transcript with `GET /v2/transcript/{id}`, saves the diarized utterances to Convex, extracts insight with the Mastra agent (default: an ordered OpenRouter free-model fallback chain using `OPENROUTER_API_KEY`; override with `MASTRA_MODEL`), and marks the meeting ready. Duplicate webhook deliveries are skipped once the meeting is ready; requeueing detaches the old transcript ID so stale webhooks are ignored.
- Required Next.js env: `APP_URL` (publicly reachable for AssemblyAI), `ASSEMBLYAI_API_KEY`, `ASSEMBLYAI_WEBHOOK_SECRET`, `OPENROUTER_API_KEY` (or `MASTRA_MODEL` plus the matching provider key), and Inngest keys or a running local Inngest dev server (`pnpm inngest:start`).

### Model provider notes

- **Default — OpenRouter free models:** `MASTRA_MODEL` can be a single `provider/model` route or a comma-separated fallback list. The built-in default tries `openrouter/nvidia/nemotron-3.5-super-vl:free`, `openrouter/z-ai/glm-5.3:free`, and `openrouter/prime-intellect/intellect-4:free` in order. OpenRouter free models are rate limited (for example 20 requests/minute and 50 requests/day before 10 credits have been purchased), and free-model availability can change; the fallback list only helps with provider/model failures, not an exhausted account-wide daily quota.
- **Other zero-cost routes:** set `MASTRA_MODEL` to a Groq route (`groq/openai/gpt-oss-120b` with `GROQ_API_KEY`) or a Google Gemini route (`google/gemini-3.5-flash-lite` with `GOOGLE_API_KEY`) and add that provider's key instead of `OPENROUTER_API_KEY`.
- **Mastra Gateway:** set `MASTRA_MODEL=mastra/openai/gpt-6.2-sol` and `MASTRA_GATEWAY_API_KEY` if you have Gateway credits.

## Useful checks

```bash
pnpm lint
# Convex generated types are created by `npx convex dev`; after that:
pnpm exec tsc --noEmit
pnpm build
```
