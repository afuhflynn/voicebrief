import { Resend } from "@convex-dev/resend";
import { components } from "./_generated/api";
import { query } from "./_generated/server";

/**
 * Official Convex Resend component: durable queueing, batching, retries, and
 * idempotency. `testMode` defaults to true in the component (resend.dev test
 * recipients only); VoiceBrief invites real teammates, so production delivery
 * is explicitly enabled. RESEND_API_KEY is read from the Convex environment.
 */
export const resend = new Resend(components.resend, {
  testMode: false,
});

/**
 * Safe, non-secret configuration check for the team console. The actual key
 * and sender address stay in the Convex deployment environment.
 */
export const getEmailConfiguration = query({
  args: {},
  handler: async () => {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    const from = process.env.RESEND_FROM_EMAIL?.trim();
    return {
      configured: Boolean(apiKey && from),
      hasApiKey: Boolean(apiKey),
      hasFromAddress: Boolean(from),
    };
  },
});
