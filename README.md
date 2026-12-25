# VoiceBrief

**Turn recorded conversations into traceable decisions and human-approved action items.**

VoiceBrief is an open-source meeting intelligence workspace built for **Build Break Week 2** (Convex + AssemblyAI + Mastra + Sentry). Instead of dumping raw transcripts or auto-creating unverified tasks, VoiceBrief links every extracted decision and action item back to the exact speaker-diarized transcript utterance and requires human approval before committing work.

## Key Differentiators

1. **Traceable Intelligence** — Every decision and action item stores verified `evidenceUtteranceIds`. Clicking any evidence reference jumps straight to the exact speaker turn and timestamp.
2. **Human-Controlled Execution** — AI-extracted action items enter as `suggested`. Teams explicitly approve, edit, assign, reject, or complete them.
3. **Zero Hallucinated Ownership** — If a speaker doesn't clearly claim a task or state a deadline, extraction returns `null` instead of guessing.
4. **Durable Async Pipeline** — Inngest orchestrates retries, idempotency, and step-level observability separately from Convex application state.

## Architecture v2.0

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Frontend | Next.js 16, React 19, TypeScript strict | Routing, Server Actions, RSC boundaries |
| Design System | Tailwind CSS v4, shadcn/ui (New York), OKLCH | Warm Paper / Architectural Obsidian themes, Signal Teal accent |
| Auth | Better Auth (`@convex-dev/better-auth`) | Sessions, accounts, Convex JWT integration |
| Backend | Convex | Reactive database, file storage, server functions |
| Background Jobs | Inngest | Typed Zod events, durable steps, retries, idempotency |
| Transcription | AssemblyAI | Speech-to-text, timestamps, speaker diarization |
| AI Intelligence | Mastra | Multi-step structured extraction with Zod grounding |
| Validation & UI | Zod, React Hook Form, TanStack Table, nuqs, Sonner, Lucide | End-to-end runtime contracts & accessible UX |
| Observability | Sentry | Error capture & runtime monitoring |
| Quality | Vitest, GitHub Actions | Unit tests, typecheck, lint, build CI |

> **Core boundary rule:** Convex is the source of truth for application state. Inngest is the source of truth for background execution state. Better Auth is the source of truth for identity.

## Quick Start

```bash
git clone https://github.com/<your-org>/voicebrief.git
cd voicebrief
pnpm install
cp .env.example .env.local
```

Explore the interactive read-only workspace immediately without API keys:

```bash
pnpm dev
# Open http://localhost:3000/demo
```

To connect the live backend pipeline:

```bash
# 1. Start Convex and generate convex/_generated/
pnpm convex:dev

# 2. Set required Convex secrets
npx convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
npx convex env set SITE_URL http://localhost:3000
npx convex env set VOICEBRIEF_INTERNAL_SECRET "$(openssl rand -hex 32)"

# 3. Run the Inngest dev server (in a separate terminal)
pnpm inngest:dev
```

See [`.env.example`](./.env.example) for all environment variables and [`CONTRIBUTING.md`](./CONTRIBUTING.md) for architecture conventions.

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Run Next.js 16 dev server (Turbopack) |
| `pnpm typecheck` | Strict TypeScript check (`tsc --noEmit`) |
| `pnpm lint` | ESLint check |
| `pnpm test` | Run Vitest suite |
| `pnpm build` | Production build |
| `pnpm convex:dev` | Start Convex dev deployment & codegen |
| `pnpm inngest:dev` | Start local Inngest dev server |

## License

[MIT](./LICENSE)
