import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { authComponent, createAuth } from "./auth";
import { timingSafeEqualString } from "./lib/auth";

const http = httpRouter();

// Register Better Auth HTTP routes on Convex deployment.
authComponent.registerRoutes(http, createAuth);

function verifyInternalSecret(request: Request): Response | null {
  const configured = process.env.VOICEBRIEF_INTERNAL_SECRET;
  const provided = request.headers.get("x-voicebrief-secret") ?? "";

  if (!configured || !provided || !timingSafeEqualString(configured, provided)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "content-type": "application/json" },
    });
  }
  return null;
}

http.route({
  path: "/internal/worker/audio",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const authError = verifyInternalSecret(request);
    if (authError) return authError;

    const body = (await request.json()) as {
      meetingId: string;
      processingVersion: number;
    };

    const result = await ctx.runQuery(
      internal.processing.getAudioForProcessing,
      {
        meetingId: body.meetingId as Id<"meetings">,
        processingVersion: body.processingVersion,
      },
    );

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  }),
});

http.route({
  path: "/internal/worker/state",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const authError = verifyInternalSecret(request);
    if (authError) return authError;

    const body = (await request.json()) as {
      meetingId: string;
      processingVersion: number;
      status:
        | "uploaded"
        | "transcribing"
        | "transcribed"
        | "analyzing"
        | "ready"
        | "failed";
      stage:
        | "queued"
        | "fetching_audio"
        | "transcribing"
        | "analyzing"
        | "finalizing"
        | "completed"
        | "failed";
      inngestEventId?: string;
      transcriptId?: string;
      errorMessage?: string;
    };

    const result = await ctx.runMutation(
      internal.processing.updateProcessingState,
      {
        ...body,
        meetingId: body.meetingId as Id<"meetings">,
      },
    );

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  }),
});

http.route({
  path: "/internal/worker/transcript",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const authError = verifyInternalSecret(request);
    if (authError) return authError;

    const body = (await request.json()) as {
      meetingId: string;
      processingVersion: number;
      transcriptId: string;
      transcriptText: string;
      durationMs?: number;
      utterances: Array<{
        externalId: string;
        speakerId: string;
        text: string;
        startMs: number;
        endMs: number;
        confidence?: number;
      }>;
    };

    const result = await ctx.runMutation(internal.processing.saveTranscript, {
      ...body,
      meetingId: body.meetingId as Id<"meetings">,
    });

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  }),
});

http.route({
  path: "/internal/worker/finalize",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const authError = verifyInternalSecret(request);
    if (authError) return authError;

    const body = (await request.json()) as {
      meetingId: string;
      processingVersion: number;
      summary: string;
      decisions: Array<{
        title: string;
        description: string;
        evidenceUtteranceIds: string[];
      }>;
      actionItems: Array<{
        title: string;
        description: string;
        assigneeName: string | null;
        dueDate: string | null;
        originalDeadlineText: string | null;
        priority: "low" | "medium" | "high";
        evidenceUtteranceIds: string[];
      }>;
    };

    const result = await ctx.runMutation(
      internal.processing.finalizeIntelligence,
      {
        ...body,
        meetingId: body.meetingId as Id<"meetings">,
      },
    );

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  }),
});

http.route({
  path: "/internal/worker/by-transcript",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const authError = verifyInternalSecret(request);
    if (authError) return authError;

    const body = (await request.json()) as { transcriptId: string };
    const result = await ctx.runQuery(
      internal.processing.getMeetingByTranscriptId,
      { transcriptId: body.transcriptId },
    );

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  }),
});

export default http;
