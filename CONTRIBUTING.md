# Contributing to VoiceBrief

Thanks for contributing to **VoiceBrief**! VoiceBrief is an open-source workspace that turns recorded conversations into traceable decisions and human-approved action items.

## Local Setup

1. Clone the repository and install dependencies:

   ```bash
   pnpm install
   ```

2. Copy environment variables:

   ```bash
   cp .env.example .env.local
   ```

3. Start Convex in dev mode (creates/links your deployment and generates `convex/_generated/`):

   ```bash
   pnpm convex:dev
   ```

4. Configure Better Auth & internal secrets in your Convex environment:

   ```bash
   npx convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
   npx convex env set SITE_URL http://localhost:3000
   npx convex env set VOICEBRIEF_INTERNAL_SECRET "$(openssl rand -hex 32)"
   ```

5. Start the Next.js app and (optionally) the Inngest dev server:

   ```bash
   pnpm dev
   pnpm inngest:dev
   ```

> Tip: You can explore the interactive read-only workspace at `/demo` without configuring external API keys.

## Architectural Rules

- **Clear system boundaries:** Convex owns application state, Inngest owns background job lifecycle, Better Auth owns identity, AssemblyAI owns transcription, and Mastra owns structured intelligence extraction.
- **End-to-end type safety:** Never duplicate Convex backend types manually. Use generated Convex references (`api`, `Doc`, `Id`) and shared Zod schemas from `src/lib/contracts/`.
- **Traceable Intelligence:** Every extracted decision and action item must reference real transcript `utteranceIds`. Never invent owners or deadlines—use `null` when unspecified.
- **Human-controlled execution:** AI-extracted action items always start as `suggested`.
- **Server-side authorization:** Every user-owned Convex function must verify ownership via `convex/lib/auth.ts`. Never expose private Convex storage URLs to the browser.

## Before Opening a Pull Request

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

Please keep pull requests focused, avoid committing `.env*` files or secrets, and follow the repository's existing design tokens in `src/app/globals.css`.
