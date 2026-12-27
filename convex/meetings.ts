import { ConvexError, v } from "convex/values";
import { MAX_AUDIO_BYTES } from "../lib/contracts/meeting";
import { mutation, query } from "./_generated/server";
import { assertRole, logActivity, requireWorkspaceMember } from "./lib/auth";
import { audioSourceValidator, meetingStatusValidator } from "./schema";

export const generateUploadUrl = mutation({
  args: {
    organizationId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const workspace = await requireWorkspaceMember(ctx, args.organizationId);
    assertRole(workspace, ["owner", "admin", "member"], "upload recordings");
    return await ctx.storage.generateUploadUrl();
  },
});

export const createMeetingFromUpload = mutation({
  args: {
    organizationId: v.optional(v.string()),
    title: v.string(),
    description: v.optional(v.string()),
    source: audioSourceValidator,
    storageId: v.id("_storage"),
    fileName: v.string(),
    mimeType: v.string(),
    fileSizeBytes: v.number(),
    durationSeconds: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const workspace = await requireWorkspaceMember(ctx, args.organizationId);
    assertRole(workspace, ["owner", "admin", "member"], "create meetings");

    const trimmedTitle = args.title.trim();
    if (trimmedTitle.length < 2) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: "Meeting title must be at least 2 characters.",
      });
    }
    if (args.fileSizeBytes <= 0 || args.fileSizeBytes > MAX_AUDIO_BYTES) {
      throw new ConvexError({
        code: "INVALID_FILE_SIZE",
        message: "Audio file must be between 1 byte and 100 MB.",
      });
    }

    const now = Date.now();
    const meetingId = await ctx.db.insert("meetings", {
      organizationId: workspace.organizationId,
      teamId: workspace.teamId ?? undefined,
      createdByUserId: workspace.userId,
      createdByName: workspace.userName,
      title: trimmedTitle,
      description: args.description?.trim() || undefined,
      source: args.source,
      status: "queued",
      progressStep: "Audio stored — queued for durable transcription",
      storageId: args.storageId,
      fileName: args.fileName,
      mimeType: args.mimeType,
      fileSizeBytes: args.fileSizeBytes,
      durationSeconds: args.durationSeconds,
      processingStartedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    await logActivity(
      ctx,
      workspace,
      args.source === "live_recording"
        ? "meeting.recorded"
        : "meeting.uploaded",
      trimmedTitle,
      meetingId,
    );

    return { meetingId, organizationId: workspace.organizationId };
  },
});

export const listMeetings = query({
  args: {
    organizationId: v.optional(v.string()),
    status: v.optional(meetingStatusValidator),
    search: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const workspace = await requireWorkspaceMember(ctx, args.organizationId);
    const limit = Math.min(Math.max(args.limit ?? 50, 1), 100);

    const searchQuery = args.search?.trim();
    const { status } = args;

    if (searchQuery && searchQuery.length > 0) {
      return await ctx.db
        .query("meetings")
        .withSearchIndex("search_meetings", (q) => {
          const base = q
            .search("title", searchQuery)
            .eq("organizationId", workspace.organizationId);
          return status ? base.eq("status", status) : base;
        })
        .take(limit);
    }

    if (status) {
      return await ctx.db
        .query("meetings")
        .withIndex("by_org_status", (q) =>
          q.eq("organizationId", workspace.organizationId).eq("status", status),
        )
        .order("desc")
        .take(limit);
    }

    return await ctx.db
      .query("meetings")
      .withIndex("by_org_createdAt", (q) =>
        q.eq("organizationId", workspace.organizationId),
      )
      .order("desc")
      .take(limit);
  },
});

export const getDashboardSummary = query({
  args: {
    organizationId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const workspace = await requireWorkspaceMember(ctx, args.organizationId);

    const meetings = await ctx.db
      .query("meetings")
      .withIndex("by_org_createdAt", (q) =>
        q.eq("organizationId", workspace.organizationId),
      )
      .order("desc")
      .take(100);

    const actionItems = await ctx.db
      .query("actionItems")
      .withIndex("by_org", (q) =>
        q.eq("organizationId", workspace.organizationId),
      )
      .take(200);

    const decisions = await ctx.db
      .query("decisions")
      .withIndex("by_org", (q) =>
        q.eq("organizationId", workspace.organizationId),
      )
      .take(200);

    const activity = await ctx.db
      .query("workspaceActivity")
      .withIndex("by_org_createdAt", (q) =>
        q.eq("organizationId", workspace.organizationId),
      )
      .order("desc")
      .take(12);

    const readyCount = meetings.filter((m) => m.status === "ready").length;
    const processingCount = meetings.filter((m) =>
      [
        "queued",
        "uploading",
        "transcribing",
        "extracting",
        "recording",
      ].includes(m.status),
    ).length;
    const openActionItems = actionItems.filter(
      (a) => a.status !== "done",
    ).length;

    return {
      role: workspace.role,
      organizationId: workspace.organizationId,
      stats: {
        totalMeetings: meetings.length,
        readyMeetings: readyCount,
        processingMeetings: processingCount,
        totalDecisions: decisions.length,
        openActionItems,
        totalActionItems: actionItems.length,
      },
      recentMeetings: meetings.slice(0, 8),
      recentActivity: activity,
    };
  },
});

export const getMeetingDetail = query({
  args: {
    meetingId: v.id("meetings"),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) return null;

    const workspace = await requireWorkspaceMember(ctx, meeting.organizationId);

    const [utterances, decisions, actionItems] = await Promise.all([
      ctx.db
        .query("utterances")
        .withIndex("by_meeting_order", (q) => q.eq("meetingId", meeting._id))
        .collect(),
      ctx.db
        .query("decisions")
        .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
        .collect(),
      ctx.db
        .query("actionItems")
        .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
        .collect(),
    ]);

    return {
      meeting,
      utterances,
      decisions,
      actionItems,
      role: workspace.role,
    };
  },
});

export const getAudioPlaybackUrl = query({
  args: {
    meetingId: v.id("meetings"),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting || !meeting.storageId) return null;
    await requireWorkspaceMember(ctx, meeting.organizationId);
    return await ctx.storage.getUrl(meeting.storageId);
  },
});

export const updateMeeting = mutation({
  args: {
    meetingId: v.id("meetings"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Meeting not found.",
      });
    }
    const workspace = await requireWorkspaceMember(ctx, meeting.organizationId);
    assertRole(workspace, ["owner", "admin", "member"], "edit meetings");

    const patch: Partial<typeof meeting> = { updatedAt: Date.now() };
    if (args.title !== undefined) patch.title = args.title.trim();
    if (args.description !== undefined) {
      patch.description = args.description.trim() || undefined;
    }

    await ctx.db.patch(args.meetingId, patch);
    await logActivity(
      ctx,
      workspace,
      "meeting.updated",
      patch.title ?? meeting.title,
      args.meetingId,
    );
  },
});

export const deleteMeeting = mutation({
  args: {
    meetingId: v.id("meetings"),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) return;
    const workspace = await requireWorkspaceMember(ctx, meeting.organizationId);
    assertRole(workspace, ["owner", "admin"], "delete meetings");

    const [utterances, decisions, actionItems] = await Promise.all([
      ctx.db
        .query("utterances")
        .withIndex("by_meeting_order", (q) => q.eq("meetingId", meeting._id))
        .collect(),
      ctx.db
        .query("decisions")
        .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
        .collect(),
      ctx.db
        .query("actionItems")
        .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
        .collect(),
    ]);

    for (const u of utterances) await ctx.db.delete(u._id);
    for (const d of decisions) await ctx.db.delete(d._id);
    for (const a of actionItems) await ctx.db.delete(a._id);
    if (meeting.storageId) {
      await ctx.storage.delete(meeting.storageId);
    }
    await ctx.db.delete(meeting._id);

    await logActivity(ctx, workspace, "meeting.deleted", meeting.title);
  },
});

export const requeueMeeting = mutation({
  args: {
    meetingId: v.id("meetings"),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Meeting not found.",
      });
    }
    const workspace = await requireWorkspaceMember(ctx, meeting.organizationId);
    assertRole(workspace, ["owner", "admin", "member"], "reprocess meetings");

    await ctx.db.patch(meeting._id, {
      status: "queued",
      progressStep: "Re-queued for transcription and extraction",
      errorMessage: undefined,
      // Detach the previous transcript so a late webhook from the old job
      // cannot complete the requeued meeting.
      assemblyTranscriptId: undefined,
      processingStartedAt: Date.now(),
      updatedAt: Date.now(),
    });

    await logActivity(
      ctx,
      workspace,
      "meeting.requeued",
      meeting.title,
      meeting._id,
    );

    return { meetingId: meeting._id, organizationId: meeting.organizationId };
  },
});
