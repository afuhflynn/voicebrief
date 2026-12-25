import { z } from "zod";

const ServerEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_CONVEX_URL: z.string().url().optional(),
  NEXT_PUBLIC_CONVEX_SITE_URL: z.string().url().optional(),
  VOICEBRIEF_INTERNAL_SECRET: z.string().min(8).optional(),
  ASSEMBLYAI_API_KEY: z.string().min(1).optional(),
  ASSEMBLYAI_WEBHOOK_SECRET: z.string().min(8).optional(),
  OPENAI_API_KEY: z.string().min(1).optional(),
  VOICEBRIEF_MASTRA_MODEL: z.string().min(1).default("openai/gpt-4o-mini"),
  SENTRY_DSN: z.string().url().optional(),
});

export type ServerEnv = z.infer<typeof ServerEnvSchema>;

export function getServerEnv(): ServerEnv {
  return ServerEnvSchema.parse({
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    NEXT_PUBLIC_CONVEX_URL: process.env.NEXT_PUBLIC_CONVEX_URL || undefined,
    NEXT_PUBLIC_CONVEX_SITE_URL:
      process.env.NEXT_PUBLIC_CONVEX_SITE_URL || undefined,
    VOICEBRIEF_INTERNAL_SECRET:
      process.env.VOICEBRIEF_INTERNAL_SECRET || undefined,
    ASSEMBLYAI_API_KEY: process.env.ASSEMBLYAI_API_KEY || undefined,
    ASSEMBLYAI_WEBHOOK_SECRET:
      process.env.ASSEMBLYAI_WEBHOOK_SECRET || undefined,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY || undefined,
    VOICEBRIEF_MASTRA_MODEL:
      process.env.VOICEBRIEF_MASTRA_MODEL || "openai/gpt-4o-mini",
    SENTRY_DSN: process.env.SENTRY_DSN || undefined,
  });
}

export function isConvexConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_CONVEX_URL &&
      process.env.NEXT_PUBLIC_CONVEX_SITE_URL,
  );
}
