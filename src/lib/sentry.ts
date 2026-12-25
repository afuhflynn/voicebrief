import * as Sentry from "@sentry/nextjs";

export function captureError(
  error: unknown,
  context: Record<string, string | number | boolean | undefined> = {},
): void {
  if (process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN) {
    Sentry.captureException(error, { extra: context });
    return;
  }
  console.error("[VoiceBrief]", error, context);
}
