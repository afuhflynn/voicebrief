import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { meetingStatusValidator, priorityValidator } from "./schema";

export const getMeetingForWorker = internalQuery({
  args: {
    meetingId: v.id("meetings"),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) return null;
    const audioUrl = meeting.storageId
      ? await ctx.storage.getUrl(meeting.storageId)
      : null;
    return {
      meeting,
      audioUrl,
    };
  },
});

export const getMeetingByTranscriptId = internalQuery({
  args: {
    transcriptId: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("meetings")
      .withIndex("by_assembly_id", (q) =>
        q.eq("assemblyTranscriptId", args.transcriptId),
      )
      .unique();
  },
});

export const updateProcessingStatus = internalMutation({
  args: {
    meetingId: v.id("meetings"),
    status: meetingStatusValidator,
    progressStep: v.optional(v.string()),
    assemblyTranscriptId: v.optional(v.string()),
    errorMessage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) return null;

    await ctx.db.patch(meeting._id, {
      status: args.status,
      ...(args.progressStep !== undefined
        ? { progressStep: args.progressStep }
        : {}),
      ...(args.assemblyTranscriptId !== undefined
        ? { assemblyTranscriptId: args.assemblyTranscriptId }
        : {}),
      errorMessage: args.errorMessage,
      updatedAt: Date.now(),
    });
    return { ok: true };
  },
});

export const saveTranscript = internalMutation({
  args: {
    meetingId: v.id("meetings"),
    assemblyTranscriptId: v.string(),
    fullTranscriptText: v.string(),
    languageCode: v.optional(v.string()),
    durationSeconds: v.optional(v.number()),
    speakerCount: v.optional(v.number()),
    utterances: v.array(
      v.object({
        speaker: v.string(),
        text: v.string(),
        startMs: v.number(),
        endMs: v.number(),
        confidence: v.optional(v.number()),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) return null;

    // Idempotent overwrite on retry: replace existing utterances for this meeting.
    const existing = await ctx.db
      .query("utterances")
      .withIndex("by_meeting_order", (q) => q.eq("meetingId", meeting._id))
      .collect();
    for (const row of existing) {
      await ctx.db.delete(row._id);
    }

    for (let i = 0; i < args.utterances.length; i++) {
      const u = args.utterances[i];
      await ctx.db.insert("utterances", {
        meetingId: meeting._id,
        organizationId: meeting.organizationId,
        speaker: u.speaker,
        text: u.text,
        startMs: u.startMs,
        endMs: u.endMs,
        confidence: u.confidence,
        orderIndex: i,
      });
    }

    await ctx.db.patch(meeting._id, {
      status: "extracting",
      progressStep: "Transcript ready — extracting decisions & action items",
      assemblyTranscriptId: args.assemblyTranscriptId,
      fullTranscriptText: args.fullTranscriptText,
      languageCode: args.languageCode,
      durationSeconds: args.durationSeconds ?? meeting.durationSeconds,
      speakerCount: args.speakerCount,
      updatedAt: Date.now(),
    });

    return { utteranceCount: args.utterances.length };
  },
});

export const saveInsights = internalMutation({
  args: {
    meetingId: v.id("meetings"),
    executiveSummary: v.string(),
    keyTakeaways: v.array(v.string()),
    openQuestions: v.array(v.string()),
    topics: v.array(
      v.object({
        title: v.string(),
        summary: v.string(),
        startMs: v.optional(v.number()),
      }),
    ),
    decisions: v.array(
      v.object({
        summary: v.string(),
        rationale: v.optional(v.string()),
        speakerLabel: v.optional(v.string()),
        timestampMs: v.optional(v.number()),
        sourceQuote: v.optional(v.string()),
        confidence: v.optional(v.number()),
      }),
    ),
    actionItems: v.array(
      v.object({
        title: v.string(),
        ownerName: v.optional(v.string()),
        dueDateLabel: v.optional(v.string()),
        priority: priorityValidator,
        sourceQuote: v.optional(v.string()),
        timestampMs: v.optional(v.number()),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) return null;

    // Idempotent replace on retry.
    const existingDecisions = await ctx.db
      .query("decisions")
      .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
      .collect();
    for (const d of existingDecisions) await ctx.db.delete(d._id);

    const existingItems = await ctx.db
      .query("actionItems")
      .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
      .collect();
    for (const item of existingItems) await ctx.db.delete(item._id);

    const now = Date.now();
    for (const d of args.decisions) {
      await ctx.db.insert("decisions", {
        meetingId: meeting._id,
        organizationId: meeting.organizationId,
        summary: d.summary,
        rationale: d.rationale,
        speakerLabel: d.speakerLabel,
        timestampMs: d.timestampMs,
        sourceQuote: d.sourceQuote,
        confidence: d.confidence,
        createdAt: now,
      });
    }

    for (const a of args.actionItems) {
      await ctx.db.insert("actionItems", {
        meetingId: meeting._id,
        organizationId: meeting.organizationId,
        title: a.title,
        ownerName: a.ownerName,
        dueDateLabel: a.dueDateLabel,
        priority: a.priority,
        status: "open",
        sourceQuote: a.sourceQuote,
        timestampMs: a.timestampMs,
        createdAt: now,
        updatedAt: now,
      });
    }

    await ctx.db.patch(meeting._id, {
      status: "ready",
      progressStep: "Ready for team review",
      executiveSummary: args.executiveSummary,
      keyTakeaways: args.keyTakeaways,
      openQuestions: args.openQuestions,
      topics: args.topics,
      completedAt: now,
      errorMessage: undefined,
      updatedAt: now,
    });

    await ctx.db.insert("workspaceActivity", {
      organizationId: meeting.organizationId,
      meetingId: meeting._id,
      actorUserId: "system",
      actorName: "VoiceBrief Pipeline",
      event: "meeting.ready",
      detail: `${args.decisions.length} decisions · ${args.actionItems.length} action items`,
      createdAt: now,
    });

    return {
      decisionCount: args.decisions.length,
      actionItemCount: args.actionItems.length,
    };
  },
});

export const markFailed = internalMutation({
  args: {
    meetingId: v.id("meetings"),
    errorMessage: v.string(),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) return null;
    await ctx.db.patch(meeting._id, {
      status: "failed",
      progressStep: "Processing failed",
      errorMessage: args.errorMessage,
      updatedAt: Date.now(),
    });
    return { ok: true };
  },
});
