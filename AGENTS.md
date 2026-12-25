# AGENTS.md — VoiceBrief Engineering Conventions

## Architecture v2.0 Boundaries
- **Identity:** Better Auth via `@convex-dev/better-auth` registered in `convex/convex.config.ts`.
- **Application State:** Convex (`convex/schema.ts`, queries, mutations, internal functions, file storage).
- **Background Jobs:** Inngest (`src/inngest/`) owns durable processing lifecycle, retries, and idempotency. Do NOT introduce a second queue system.
- **Transcription:** AssemblyAI (`speaker_labels: true`) produces timestamped utterances.
- **AI Intelligence:** Mastra (`src/mastra/`) owns structured multi-step extraction and Zod-validated grounding.
- **Observability:** Sentry (`src/lib/sentry.ts`, `next.config.ts`).

## Type Safety & Security Rules
- TypeScript `strict: true` and `noUncheckedIndexedAccess: true`.
- Shared Zod contracts live in `src/lib/contracts/`. Infer types with `z.infer<...>`.
- Every Convex function uses argument validators (`v.*`). Every user-owned query/mutation verifies ownership via `convex/lib/auth.ts`.
- Never return raw Convex audio storage URLs to client queries.
- Never invent task owners or deadlines; return `null` when unspecified in the transcript.
- Every AI-extracted decision and action item must reference verified transcript utterance IDs.
- AI-extracted tasks always enter as `suggested` until a human approves, edits, or rejects them.

## Design System Rules (No AI Slop)
- Use shadcn/ui New York style primitives with Tailwind CSS v4 OKLCH tokens in `src/app/globals.css`.
- Light mode: Warm Paper (`--background`), crisp white cards, warm stone sidebar.
- Dark mode: Architectural Obsidian (`--background`), elevated graphite cards.
- Signature Accent: Signal Teal (`--primary`) — never generic purple/blue gradients, glowing blobs, or gratuitous "sparkle" icons.
- Use `tabular-nums` for counts/metrics and `font-mono` for timestamps, utterance IDs, and keyboard hints.

## Verification Commands
- `pnpm typecheck`
- `pnpm lint`
- `pnpm test`
- `pnpm build`
