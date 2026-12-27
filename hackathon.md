# Hackathon log

- **Project:** VoiceBrief
- **Event:** Build Break
- **What it does:** Editorial meeting audio workspace that turns uploaded recordings and live browser sessions into searchable speaker-diarized transcripts, quote-grounded decisions, and assignable action items inside shared team workspaces.
- **Live app:** not deployed
- **Repo:** https://github.com/afuhflynn/voicebrief
- **Frontend:** Vercel
- **Convex deployment:** dev deployment `ardent-sturgeon-916` (`https://ardent-sturgeon-916.convex.cloud`)
- **Components:** betterAuth (local install of @convex-dev/better-auth), resend (`@convex-dev/resend` 0.2.10)
- **Partner stack:** convex, resend, mastra, assemblyai
- **Convex features:** schema, tables, indexes, full-text search, queries, internal queries, mutations, internal mutations, HTTP actions, file storage, realtime queries
- **Auth:** Better Auth
- **AI models:** Mastra extraction with an ordered OpenRouter free-model fallback chain (`openrouter/nvidia/nemotron-3.5-super-vl:free`, `openrouter/z-ai/glm-5.3:free`, `openrouter/prime-intellect/intellect-4:free`) via `OPENROUTER_API_KEY` (overridable with `MASTRA_MODEL`); AssemblyAI `assemblyai-stt-3-7` for pre-recorded transcription
- **Started:** 2026-12-25T01:48:03Z
- **Last updated:** 2026-12-27T05:13:46Z

## Partner evidence

- **Convex:** multi-tenant schema with search indexes, RBAC-checked queries/mutations, private internal HTTP actions, file storage, and local Better Auth component (`convex/schema.ts`, `convex/convex.config.ts`, `convex/meetings.ts`, `convex/actionItems.ts`, `convex/processing.ts`, `convex/http.ts`)
- **Mastra:** structured meeting insight extraction agent with ordered OpenRouter free-model fallback (overridable with `MASTRA_MODEL`) validated with Zod schemas (`mastra/agents/meeting-analyst.ts`, `mastra/index.ts`, `inngest/functions/handle-transcription-webhook.ts`)
- **AssemblyAI:** speaker-diarized transcription pinned to `assemblyai-stt-3-7`, authenticated completion webhook with fast `2xx` response, and durable Inngest consumer that fetches `GET /v2/transcript/{id}` (`lib/assemblyai.ts`, `app/api/webhooks/assemblyai/route.ts`, `inngest/functions/process-meeting.ts`, `inngest/functions/handle-transcription-webhook.ts`)
- **Resend:** official Convex Resend component queues branded workspace invitation emails from the Better Auth `sendInvitationEmail` hook, with idempotency and a signed delivery-status webhook, plus an in-app accept/decline flow (`convex/emails.ts`, `convex/lib/invitationEmail.ts`, `convex/auth.ts`, `convex/http.ts`, `convex/convex.config.ts`, `app/(auth)/accept-invitation/page.tsx`). Live-tested on the dev deployment: invitation email delivered via Resend with verified `afuhlabs.com` sender, and `email.sent` / `email.delivered` webhook events stored by the component (`status: delivered`).

## Log

### 2026-12-27 - 9f8866c
Reset to a clean Next.js 16.5.3, React 19.3.1, Tailwind CSS 4.3.3, and Biome 2.4.2 starter after initial setup commits (`package.json`, `next.config.ts`, `biome.json`).

### 2026-12-27 - working tree
Built the VoiceBrief MVP with dual audio capture (live MediaRecorder waveform studio and file upload dropzone), shared team workspaces powered by Better Auth's local Convex component (`organization`, `member`, `invitation`, `team`, `teamMember`, custom 4-tier RBAC roles, active sessions, and TOTP 2FA), and a durable Inngest pipeline orchestrating AssemblyAI transcription and Mastra Zod-validated extraction. Added the warm editorial landing page, interactive local-sample `/demo` workspace, `/dashboard`, `/meetings`, `/meetings/new`, `/meetings/[meetingId]`, `/tasks`, and `/team` views (`convex/schema.ts`, `convex/auth.ts`, `convex/betterAuth/schema.ts`, `convex/http.ts`, `inngest/functions/process-meeting.ts`, `lib/assemblyai.ts`, `mastra/agents/meeting-analyst.ts`, `components/meetings/live-recorder.tsx`, `app/(workspace)/team/page.tsx`). Note: `npx convex dev` has not been run yet in this environment, so `convex/_generated/` and live deployments are pending setup.

### 2026-12-27 - Resend invitations
Wired workspace invitations to Resend through the official Convex Resend component (`convex/convex.config.ts`, `convex/emails.ts`): queued delivery with retries, batching, idempotency keys, and real-recipient `testMode` disabled. Added a branded invitation email/text template (`convex/lib/invitationEmail.ts`), Better Auth `sendInvitationEmail` delivery with the `SITE_URL` accept link (`convex/auth.ts`), signed Resend delivery webhook (`convex/http.ts` at `/resend-webhook`), configuration gating in the team console (`app/(workspace)/team/page.tsx`), and `/accept-invitation` accept/decline flow with safe post-login redirects (`app/(auth)/accept-invitation/page.tsx`, sign-in/sign-up redirect handling). Documented Next.js and Convex environment variables in `.env.example` and `README.md`. Ran Convex codegen/push on an anonymous local deployment and verified sign-up, organization creation, invite, wrong-account rejection, accept (active workspace updated), decline, and queued Resend email contents with a dummy API key. Biome, TypeScript, and `next build` pass.

### 2026-12-27 - live Resend verification
Created cloud dev deployment `ardent-sturgeon-916` (project `voicebrief`), configured Convex env vars (`BETTER_AUTH_SECRET`, `SITE_URL` set to the ngrok HTTPS app URL, `INTERNAL_API_SECRET`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_WEBHOOK_SECRET`), and pointed the Resend webhook at `https://ardent-sturgeon-916.convex.site/resend-webhook` (all `email.*` events). Verified via HTTP against the live dev deployment: owner sign-up, org creation, invite to `delivered@resend.dev`, invitee sign-up, invitation load, and acceptance with active workspace updated. Resend delivered the branded invitation with an ngrok `SITE_URL` acceptance link, and the webhook stored `email.sent` and `email.delivered` events; component email status reached `delivered`. Also confirmed local Next.js dev server and ngrok app URL both return 200 for `/`, `/accept-invitation`, and `/api/auth/get-session`.

### 2026-12-27 - webhook-driven AssemblyAI + Mastra Gateway
Switched the AssemblyAI/Mastra pipeline to the documented webhook architecture. AssemblyAI submissions now pin `speech_models: ["assemblyai-stt-3-7"]`, disable disfluencies, and require `APP_URL` + `ASSEMBLYAI_WEBHOOK_SECRET` so every job registers its authenticated completion webhook (`lib/assemblyai.ts`). The Next.js webhook route returns `2xx` immediately after enqueueing `voicebrief/assemblyai.completed` (returning `5xx` on enqueue failure so AssemblyAI retries), and a new Inngest consumer fetches the full transcript with `GET /v2/transcript/{id}`, saves utterances, runs the Mastra extraction agent, and saves insights (`app/api/webhooks/assemblyai/route.ts`, `inngest/functions/handle-transcription-webhook.ts`, `inngest/functions/process-meeting.ts`, `convex/processing.ts`, `convex/http.ts`, `lib/convex-worker.ts`). Removed the 30×8s polling loop and detached old transcript IDs on requeue so stale webhooks cannot complete a requeued meeting. Default Mastra model is now `mastra/openai/gpt-6.2-sol` via `MASTRA_GATEWAY_API_KEY`, with `.env.example`, `.env.local`, and `README.md` updated (`mastra/agents/meeting-analyst.ts`). Browser capture remains batch `MediaRecorder`; true streaming transcription (AudioWorklet PCM16 / WebSocket / explicit `Terminate`) is intentionally out of scope and documented as such.

### 2026-12-27 - multi-process dev runner (mprocs)
Added an mprocs setup modeled on the genesyz repo so local development can run all services from one terminal: `mprocs.yaml` defines `next-dev`, `convex-dev`, `inngest-dev`, and `ngrok-dev` panes, with `pnpm dev:all` as the entrypoint (`package.json`). Added `convex:dev` and `inngest:start` scripts, `mprocs` and local `inngest-cli` devDependencies, `allowBuilds: inngest-cli: true` in `pnpm-workspace.yaml`, and `mprocs.log` in `.gitignore`. Updated `README.md` and `.env.example` with `pnpm dev:all` usage and mprocs keybindings.

### 2026-12-27 - OpenRouter free-model extraction
Switched Mastra meeting extraction from the paid Mastra Gateway default to OpenRouter free models so the demo runs without Gateway credits. `MASTRA_MODEL` now accepts one route or a comma-separated fallback list; the default chain tries `openrouter/nvidia/nemotron-3.5-super-vl:free`, `openrouter/z-ai/glm-5.3:free`, and `openrouter/prime-intellect/intellect-4:free` in order with immediate fallback on provider failure (`mastra/agents/meeting-analyst.ts`). Updated `.env.example`, `.env.local` (untracked), `README.md`, and this log for `OPENROUTER_API_KEY`. Verified live against OpenRouter: the primary model returned Zod-valid structured insights for a speaker-diarized sample transcript, and the chain automatically recovered when the first free model was upstream rate-limited. `pnpm exec tsc --noEmit`, `pnpm lint`, and `pnpm build` pass.
