import { v, ConvexError } from "convex/values";
import { mutation, query } from "./_generated/server";
import { assertMeetingOwner, requireUserId } from "./lib/auth";
import { meetingStatusValidator } from "./schema";

const ALLOWED_AUDIO_MIME_TYPES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/wav",
  "audio/x-wav",
  "audio/webm",
  "audio/ogg",
  "audio/flac",
]);

const MAX_AUDIO_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB

export const list = query({
  args: {
    status: v.optional(meetingStatusValidator),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const meetings = args.status
      ? await ctx.db
          .query("meetings")
          .withIndex("by_owner_status", (q) =>
            q.eq("ownerId", userId).eq("status", args.status!),
          )
          .collect()
      : await ctx.db
          .query("meetings")
          .withIndex("by_owner", (q) => q.eq("ownerId", userId))
          .order("desc")
          .collect();

    return meetings.map((m) => ({
      _id: m._id,
      _creationTime: m._creationTime,
      title: m.title,
      meetingDate: m.meetingDate,
      audioFilename: m.audioFilename,
      audioMimeType: m.audioMimeType,
      audioSizeBytes: m.audioSizeBytes,
      durationMs: m.durationMs,
      status: m.status,
      processingVersion: m.processingVersion,
      summary: m.summary,
      speakerCount: m.speakerCount,
      errorMessage: m.errorMessage,
      createdAt: m.createdAt,
      updatedAt: m.updatedAt,
      processedAt: m.processedAt,
    }));
  },
});

export const getById = query({
  args: {
    meetingId: v.id("meetings"),
  },
  handler: async (ctx, args) => {
    const { meeting } = await assertMeetingOwner(ctx, args.meetingId);
    const [utterances, decisions, actionItems, processingRuns] =
      await Promise.all([
        ctx.db
          .query("utterances")
          .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
          .order("asc")
          .collect(),
        ctx.db
          .query("decisions")
          .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
          .order("asc")
          .collect(),
        ctx.db
          .query("actionItems")
          .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
          .order("asc")
          .collect(),
        ctx.db
          .query("processingRuns")
          .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
          .order("desc")
          .collect(),
      ]);

    // Never return raw Convex storage URLs to the browser.
    return {
      meeting: {
        _id: meeting._id,
        title: meeting.title,
        meetingDate: meeting.meetingDate,
        audioFilename: meeting.audioFilename,
        audioMimeType: meeting.audioMimeType,
        audioSizeBytes: meeting.audioSizeBytes,
        durationMs: meeting.durationMs,
        status: meeting.status,
        processingVersion: meeting.processingVersion,
        transcriptId: meeting.transcriptId,
        transcriptText: meeting.transcriptText,
        summary: meeting.summary,
        speakerCount: meeting.speakerCount,
        errorMessage: meeting.errorMessage,
        createdAt: meeting.createdAt,
        updatedAt: meeting.updatedAt,
        processedAt: meeting.processedAt,
      },
      utterances,
      decisions,
      actionItems,
      processingRuns,
    };
  },
});

export const getDashboardSummary = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const [meetings, actionItems, decisions] = await Promise.all([
      ctx.db
        .query("meetings")
        .withIndex("by_owner", (q) => q.eq("ownerId", userId))
        .order("desc")
        .collect(),
      ctx.db
        .query("actionItems")
        .withIndex("by_owner", (q) => q.eq("ownerId", userId))
        .collect(),
      ctx.db
        .query("decisions")
        .withIndex("by_owner", (q) => q.eq("ownerId", userId))
        .order("desc")
        .take(6),
    ]);

    const readyCount = meetings.filter((m) => m.status === "ready").length;
    const processingCount = meetings.filter((m) =>
      ["uploaded", "transcribing", "transcribed", "analyzing"].includes(m.status),
    ).length;
    const suggestedTasks = actionItems.filter(
      (item) => item.status === "suggested",
    ).length;
    const openTasks = actionItems.filter(
      (item) =>
        item.status === "approved" || item.status === "in_progress",
    ).length;
    const completedTasks = actionItems.filter(
      (item) => item.status === "completed",
    ).length;

    return {
      metrics: {
        totalMeetings: meetings.length,
        readyMeetings: readyCount,
        processingMeetings: processingCount,
        suggestedTasks,
        openTasks,
        completedTasks,
      },
      recentMeetings: meetings.slice(0, 6).map((m) => ({
        _id: m._id,
        title: m.title,
        status: m.status,
        durationMs: m.durationMs,
        speakerCount: m.speakerCount,
        createdAt: m.createdAt,
        summary: m.summary,
      })),
      recentDecisions: decisions.slice(0, 5),
    };
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUserId(ctx);
    return ctx.storage.generateUploadUrl();
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    meetingDate: v.optional(v.string()),
    audioStorageId: v.id("_storage"),
    audioFilename: v.string(),
    audioMimeType: v.string(),
    audioSizeBytes: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const trimmedTitle = args.title.trim();

    if (trimmedTitle.length < 2 || trimmedTitle.length > 140) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: "Meeting title must be between 2 and 140 characters.",
      });
    }

    if (!ALLOWED_AUDIO_MIME_TYPES.has(args.audioMimeType.toLowerCase())) {
      throw new ConvexError({
        code: "UNSUPPORTED_MEDIA",
        message: "Unsupported audio format. Upload MP3, M4A, WAV, WEBM, OGG, or FLAC.",
      });
    }

    if (args.audioSizeBytes <= 0 || args.audioSizeBytes > MAX_AUDIO_SIZE_BYTES) {
      throw new ConvexError({
        code: "FILE_TOO_LARGE",
        message: "Audio file must be between 1 byte and 100 MB.",
      });
    }

    const now = Date.now();
    const meetingId = await ctx.db.insert("meetings", {
      ownerId: userId,
      title: trimmedTitle,
      meetingDate: args.meetingDate,
      audioStorageId: args.audioStorageId,
      audioFilename: args.audioFilename,
      audioMimeType: args.audioMimeType.toLowerCase(),
      audioSizeBytes: args.audioSizeBytes,
      status: "uploaded",
      processingVersion: 1,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("processingRuns", {
      meetingId,
      ownerId: userId,
      processingVersion: 1,
      stage: "queued",
      attempt: 1,
      startedAt: now,
      updatedAt: now,
    });

    return { meetingId, processingVersion: 1, ownerId: userId };
  },
});

export const requestRetry = mutation({
  args: {
    meetingId: v.id("meetings"),
  },
  handler: async (ctx, args) => {
    const { userId, meeting } = await assertMeetingOwner(ctx, args.meetingId);
    const nextVersion = meeting.processingVersion + 1;
    const now = Date.now();

    await ctx.db.patch(meeting._id, {
      status: "uploaded",
      processingVersion: nextVersion,
      errorMessage: undefined,
      updatedAt: now,
    });

    await ctx.db.insert("processingRuns", {
      meetingId: meeting._id,
      ownerId: userId,
      processingVersion: nextVersion,
      stage: "queued",
      attempt: nextVersion,
      startedAt: now,
      updatedAt: now,
    });

    return { meetingId: meeting._id, processingVersion: nextVersion, ownerId: userId };
  },
});

export const remove = mutation({
  args: {
    meetingId: v.id("meetings"),
  },
  handler: async (ctx, args) => {
    const { meeting } = await assertMeetingOwner(ctx, args.meetingId);

    const [utterances, decisions, actionItems, runs] = await Promise.all([
      ctx.db
        .query("utterances")
        .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
        .collect(),
      ctx.db
        .query("decisions")
        .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
        .collect(),
      ctx.db
        .query("actionItems")
        .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
        .collect(),
      ctx.db
        .query("processingRuns")
        .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
        .collect(),
    ]);

    await Promise.all([
      ...utterances.map((doc) => ctx.db.delete(doc._id)),
      ...decisions.map((doc) => ctx.db.delete(doc._id)),
      ...actionItems.map((doc) => ctx.db.delete(doc._id)),
      ...runs.map((doc) => ctx.db.delete(doc._id)),
    ]);

    await ctx.storage.delete(meeting.audioStorageId);
    await ctx.db.delete(meeting._id);

    return { deleted: true };
  },
});
