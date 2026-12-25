# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in VoiceBrief, please **do not** open a public GitHub issue with exploit details.

Instead, report it privately via GitHub Security Advisories on the repository with:
- A description of the issue and its potential impact
- Steps to reproduce or a minimal proof of concept
- Any suggested fix

We will acknowledge reports within 48 hours and coordinate a fix before public disclosure.

## Security Architecture Notes

- **Row-level ownership checks:** All user-owned Convex queries and mutations verify the authenticated Better Auth identity and document `ownerId` server-side.
- **Private audio storage URLs:** Convex storage URLs are accessible to anyone possessing them, so VoiceBrief generates them strictly server-side inside protected internal flows for AssemblyAI and never returns raw storage URLs to client queries.
- **Protected worker boundary:** Inngest workers communicate back to Convex via `internal` mutations/queries exposed behind a shared `VOICEBRIEF_INTERNAL_SECRET` header check with constant-time comparison.
- **Secrets management:** Never commit `.env.local` or real API keys. Use `.env.example` for variable names only.
