import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { inngest } from "@/inngest/client";
import { transcriptionCompleted } from "@/inngest/events";
import { AssemblyAIWebhookSchema } from "@/lib/contracts/meeting";
import {
  findMeetingByTranscriptId,
  updateProcessingState,
} from "@/lib/convex-server";
import { getServerEnv } from "@/lib/env";
import { captureError } from "@/lib/sentry";

function secretsMatch(expected: string, provided: string): boolean {
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(provided, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const env = getServerEnv();
  const configuredSecret = env.ASSEMBLYAI_WEBHOOK_SECRET;
  const providedSecret = request.headers.get("x-webhook-secret") ?? "";

  if (!configuredSecret || !providedSecret || !secretsMatch(configuredSecret, providedSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const json: unknown = await request.json();
    const parsed = AssemblyAIWebhookSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid webhook payload" },
        { status: 400 },
      );
    }

    const meeting = await findMeetingByTranscriptId(parsed.data.transcript_id);
    if (!meeting) {
      return NextResponse.json({ received: true, matched: false });
    }

    if (parsed.data.status === "error") {
      await updateProcessingState({
        meetingId: meeting.meetingId,
        processingVersion: meeting.processingVersion,
        status: "failed",
        stage: "failed",
        errorMessage: "AssemblyAI reported a transcription error.",
      });
    }

    await inngest.send({
      name: transcriptionCompleted.name,
      data: {
        meetingId: meeting.meetingId,
        transcriptId: parsed.data.transcript_id,
        processingVersion: meeting.processingVersion,
        status: parsed.data.status,
      },
    });

    return NextResponse.json({ received: true, matched: true });
  } catch (error) {
    captureError(error, { route: "api/webhooks/assemblyai" });
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 },
    );
  }
}
