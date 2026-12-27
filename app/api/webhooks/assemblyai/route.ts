import { NextResponse } from "next/server";
import { z } from "zod";
import { inngest } from "@/inngest/client";
import { transcriptionWebhookEvent } from "@/inngest/events";

const payloadSchema = z.object({
  transcript_id: z.string().min(1),
  status: z.enum(["completed", "error"]),
});

function timingSafeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

export async function POST(request: Request) {
  const secret = process.env.ASSEMBLYAI_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "Webhook secret is not configured" },
      { status: 503 },
    );
  }

  const provided = request.headers.get("x-voicebrief-webhook-secret") ?? "";
  if (!provided || !timingSafeCompare(provided, secret)) {
    return NextResponse.json(
      { error: "Invalid webhook secret" },
      { status: 401 },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = payloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid AssemblyAI webhook payload" },
      { status: 400 },
    );
  }

  try {
    // Enqueue only; the Inngest consumer fetches GET /v2/transcript/{id} and
    // runs the pipeline so this route stays well inside AssemblyAI's 10s limit.
    await inngest.send(
      transcriptionWebhookEvent.create({
        transcriptId: parsed.data.transcript_id,
        status: parsed.data.status,
      }),
    );
  } catch (error) {
    console.error("Failed to enqueue AssemblyAI webhook event:", error);
    // Return 5xx so AssemblyAI retries the webhook delivery.
    return NextResponse.json(
      { error: "Failed to enqueue transcription event" },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
