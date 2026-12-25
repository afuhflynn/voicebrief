import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import {
  actionItemPriorityValidator,
  meetingStatusValidator,
  processingStageValidator,
} from "./schema";

export const getAudioForProcessing = internalQuery({
  args: {
    meetingId: v.id("meetings"),
    processingVersion: v.number(),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) return null;
    if (meeting.processingVersion !== args.processingVersion) {
      return { stale: true as const };
    }

    // Short-lived URL strictly for server-side AssemblyAI ingestion.
    const audioUrl = await ctx.storage.getUrl(meeting.audioStorageId);
    if (!audioUrl) return null;

    return {
      stale: false as const,
      meetingId: meeting._id,
      ownerId: meeting.ownerId,
      title: meeting.title,
      meetingDate: meeting.meetingDate ?? new Date(meeting.createdAt).toISOString().slice(0, 10),
      processingVersion: meeting.processingVersion,
      audioUrl,
      transcriptId: meeting.transcriptId,
    };
  },
});

export const updateProcessingState = internalMutation({
  args: {
    meetingId: v.id("meetings"),
    processingVersion: v.number(),
    status: meetingStatusValidator,
    stage: processingStageValidator,
    inngestEventId: v.optional(v.string()),
    transcriptId: v.optional(v.string()),
    errorMessage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting || meeting.processingVersion !== args.processingVersion) {
      return { updated: false, reason: "stale_or_missing" };
    }

    const now = Date.now();
    await ctx.db.patch(meeting._id, {
      status: args.status,
      transcriptId: args.transcriptId ?? meeting.transcriptId,
      errorMessage: args.errorMessage,
      updatedAt: now,
    });

    const runs = await ctx.db
      .query("processingRuns")
      .withIndex("by_meeting_version", (q) =>
        q
          .eq("meetingId", meeting._id)
          .eq("processingVersion", args.processingVersion),
      )
      .collect();

    const latestRun = runs[runs.length - 1];
    if (latestRun) {
      await ctx.db.patch(latestRun._id, {
        stage: args.stage,
        inngestEventId: args.inngestEventId ?? latestRun.inngestEventId,
        errorMessage: args.errorMessage,
        finishedAt:
          args.stage === "completed" || args.stage === "failed"
            ? now
            : latestRun.finishedAt,
        updatedAt: now,
      });
    }

    return { updated: true };
  },
});

export const saveTranscript = internalMutation({
  args: {
    meetingId: v.id("meetings"),
    processingVersion: v.number(),
    transcriptId: v.string(),
    transcriptText: v.string(),
    durationMs: v.optional(v.number()),
    utterances: v.array(
      v.object({
        externalId: v.string(),
        speakerId: v.string(),
        text: v.string(),
        startMs: v.number(),
        endMs: v.number(),
        confidence: v.optional(v.number()),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting || meeting.processingVersion !== args.processingVersion) {
      return { saved: false, reason: "stale_or_missing" };
    }

    // Idempotent replace for this processingVersion.
    const existing = await ctx.db
      .query("utterances")
      .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
      .collect();
    await Promise.all(existing.map((row) => ctx.db.delete(row._id)));

    const speakers = new Set<string>();
    for (let i = 0; i < args.utterances.length; i++) {
      const utt = args.utterances[i]!;
      speakers.add(utt.speakerId);
      await ctx.db.insert("utterances", {
        meetingId: meeting._id,
        ownerId: meeting.ownerId,
        externalId: utt.externalId,
        speakerId: utt.speakerId,
        text: utt.text,
        startMs: utt.startMs,
        endMs: utt.endMs,
        confidence: utt.confidence,
        order: i,
      });
    }

    await ctx.db.patch(meeting._id, {
      status: "transcribed",
      transcriptId: args.transcriptId,
      transcriptText: args.transcriptText,
      durationMs: args.durationMs,
      speakerCount: speakers.size,
      errorMessage: undefined,
      updatedAt: Date.now(),
    });

    return { saved: true, utteranceCount: args.utterances.length };
  },
});

export const finalizeIntelligence = internalMutation({
  args: {
    meetingId: v.id("meetings"),
    processingVersion: v.number(),
    summary: v.string(),
    decisions: v.array(
      v.object({
        title: v.string(),
        description: v.string(),
        evidenceUtteranceIds: v.array(v.string()),
      }),
    ),
    actionItems: v.array(
      v.object({
        title: v.string(),
        description: v.string(),
        assigneeName: v.union(v.string(), v.null()),
        dueDate: v.union(v.string(), v.null()),
        originalDeadlineText: v.union(v.string(), v.null()),
        priority: actionItemPriorityValidator,
        evidenceUtteranceIds: v.array(v.string()),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting || meeting.processingVersion !== args.processingVersion) {
      return { finalized: false, reason: "stale_or_missing" };
    }

    // Verify all referenced utterance IDs exist on this meeting (Traceable Intelligence invariant).
    const utterances = await ctx.db
      .query("utterances")
      .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
      .collect();
    const validIds = new Set(utterances.map((u) => u.externalId));

    // Idempotent replace for this processing run.
    const [existingDecisions, existingItems] = await Promise.all([
      ctx.db
        .query("decisions")
        .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
        .collect(),
      ctx.db
        .query("actionItems")
        .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
        .collect(),
    ]);
    await Promise.all([
      ...existingDecisions.map((d) => ctx.db.delete(d._id)),
      ...existingItems.map((i) => ctx.db.delete(i._id)),
    ]);

    const now = Date.now();
    for (const decision of args.decisions) {
      await ctx.db.insert("decisions", {
        meetingId: meeting._id,
        ownerId: meeting.ownerId,
        title: decision.title,
        description: decision.description,
        evidenceUtteranceIds: decision.evidenceUtteranceIds.filter((id) =>
          validIds.has(id),
        ),
        status: "accepted",
        processingVersion: args.processingVersion,
        createdAt: now,
      });
    }

    for (const item of args.actionItems) {
      await ctx.db.insert("actionItems", {
        meetingId: meeting._id,
        ownerId: meeting.ownerId,
        title: item.title,
        description: item.description,
        assigneeName: item.assigneeName,
        dueDate: item.dueDate,
        originalDeadlineText: item.originalDeadlineText,
        priority: item.priority,
        status: "suggested", // Human approval required.
        evidenceUtteranceIds: item.evidenceUtteranceIds.filter((id) =>
          validIds.has(id),
        ),
        processingVersion: args.processingVersion,
        createdAt: now,
        updatedAt: now,
      });
    }

    await ctx.db.patch(meeting._id, {
      status: "ready",
      summary: args.summary,
      errorMessage: undefined,
      processedAt: now,
      updatedAt: now,
    });

    const runs = await ctx.db
      .query("processingRuns")
      .withIndex("by_meeting_version", (q) =>
        q
          .eq("meetingId", meeting._id)
          .eq("processingVersion", args.processingVersion),
      )
      .collect();
    const latestRun = runs[runs.length - 1];
    if (latestRun) {
      await ctx.db.patch(latestRun._id, {
        stage: "completed",
        finishedAt: now,
        updatedAt: now,
      });
    }

    return {
      finalized: true,
      decisionsSaved: args.decisions.length,
      actionItemsSaved: args.actionItems.length,
    };
  },
});

export const getMeetingByTranscriptId = internalQuery({
  args: {
    transcriptId: v.string(),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db
      .query("meetings")
      .withIndex("by_transcriptId", (q) => q.eq("transcriptId", args.transcriptId))
      .first();
    if (!meeting) return null;
    return {
      meetingId: meeting._id,
      ownerId: meeting.ownerId,
      processingVersion: meeting.processingVersion,
      status: meeting.status,
    };
  },
});
