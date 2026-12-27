import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { httpAction } from "./_generated/server";
import { authComponent, createAuth } from "./auth";
import { resend } from "./emails";

const http = httpRouter();

// Register Better Auth routes (sign-in, sign-up, organization, teams, invitations, 2FA, JWKS).
authComponent.registerRoutes(http, createAuth);

// Resend delivery events (delivered, bounced, complained, etc.).
// Configure this URL in Resend and set RESEND_WEBHOOK_SECRET in Convex.
http.route({
  path: "/resend-webhook",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    return await resend.handleResendEventWebhook(ctx, req);
  }),
});

function timingSafeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

function authorizeWorker(request: Request): Response | null {
  const configured = process.env.INTERNAL_API_SECRET;
  if (!configured) {
    return new Response(
      JSON.stringify({ error: "INTERNAL_API_SECRET is not configured" }),
      { status: 503, headers: { "Content-Type": "application/json" } },
    );
  }
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length).trim()
    : "";
  if (!token || !timingSafeCompare(token, configured)) {
    return new Response(JSON.stringify({ error: "Unauthorized worker" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  return null;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// Private server-to-server endpoints invoked by Inngest durable worker.
http.route({
  path: "/internal/meetings/get",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const denied = authorizeWorker(req);
    if (denied) return denied;
    const body = (await req.json()) as { meetingId: Id<"meetings"> };
    const result = await ctx.runQuery(internal.processing.getMeetingForWorker, {
      meetingId: body.meetingId,
    });
    if (!result) return json({ error: "Meeting not found" }, 404);
    return json(result);
  }),
});

http.route({
  path: "/internal/meetings/by-transcript",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const denied = authorizeWorker(req);
    if (denied) return denied;
    const body = (await req.json()) as { transcriptId: string };
    const meeting = await ctx.runQuery(
      internal.processing.getMeetingByTranscriptId,
      { transcriptId: body.transcriptId },
    );
    return json({ meeting });
  }),
});

http.route({
  path: "/internal/meetings/status",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const denied = authorizeWorker(req);
    if (denied) return denied;
    const body = (await req.json()) as {
      meetingId: Id<"meetings">;
      status:
        | "recording"
        | "uploading"
        | "queued"
        | "transcribing"
        | "extracting"
        | "ready"
        | "failed";
      progressStep?: string;
      assemblyTranscriptId?: string;
      errorMessage?: string;
    };
    await ctx.runMutation(internal.processing.updateProcessingStatus, body);
    return json({ ok: true });
  }),
});

http.route({
  path: "/internal/meetings/transcript",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const denied = authorizeWorker(req);
    if (denied) return denied;
    const body = (await req.json()) as {
      meetingId: Id<"meetings">;
      assemblyTranscriptId: string;
      fullTranscriptText: string;
      languageCode?: string;
      durationSeconds?: number;
      speakerCount?: number;
      utterances: {
        speaker: string;
        text: string;
        startMs: number;
        endMs: number;
        confidence?: number;
      }[];
    };
    const result = await ctx.runMutation(
      internal.processing.saveTranscript,
      body,
    );
    return json({ ok: true, ...result });
  }),
});

http.route({
  path: "/internal/meetings/insights",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const denied = authorizeWorker(req);
    if (denied) return denied;
    const body = (await req.json()) as {
      meetingId: Id<"meetings">;
      executiveSummary: string;
      keyTakeaways: string[];
      openQuestions: string[];
      topics: { title: string; summary: string; startMs?: number }[];
      decisions: {
        summary: string;
        rationale?: string;
        speakerLabel?: string;
        timestampMs?: number;
        sourceQuote?: string;
        confidence?: number;
      }[];
      actionItems: {
        title: string;
        ownerName?: string;
        dueDateLabel?: string;
        priority: "high" | "medium" | "low";
        sourceQuote?: string;
        timestampMs?: number;
      }[];
    };
    const result = await ctx.runMutation(
      internal.processing.saveInsights,
      body,
    );
    return json({ ok: true, ...result });
  }),
});

http.route({
  path: "/internal/meetings/fail",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const denied = authorizeWorker(req);
    if (denied) return denied;
    const body = (await req.json()) as {
      meetingId: Id<"meetings">;
      errorMessage: string;
    };
    await ctx.runMutation(internal.processing.markFailed, body);
    return json({ ok: true });
  }),
});

export default http;
