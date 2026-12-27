import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const meetingStatusValidator = v.union(
  v.literal("recording"),
  v.literal("uploading"),
  v.literal("queued"),
  v.literal("transcribing"),
  v.literal("extracting"),
  v.literal("ready"),
  v.literal("failed"),
);

export const audioSourceValidator = v.union(
  v.literal("upload"),
  v.literal("live_recording"),
);

export const priorityValidator = v.union(
  v.literal("high"),
  v.literal("medium"),
  v.literal("low"),
);

export const actionItemStatusValidator = v.union(
  v.literal("open"),
  v.literal("in_progress"),
  v.literal("done"),
);

export default defineSchema({
  meetings: defineTable({
    organizationId: v.string(),
    teamId: v.optional(v.string()),
    createdByUserId: v.string(),
    createdByName: v.string(),
    title: v.string(),
    description: v.optional(v.string()),
    source: audioSourceValidator,
    status: meetingStatusValidator,
    progressStep: v.optional(v.string()),
    errorMessage: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
    fileName: v.string(),
    mimeType: v.string(),
    fileSizeBytes: v.number(),
    durationSeconds: v.optional(v.number()),
    assemblyTranscriptId: v.optional(v.string()),
    languageCode: v.optional(v.string()),
    speakerCount: v.optional(v.number()),
    fullTranscriptText: v.optional(v.string()),
    executiveSummary: v.optional(v.string()),
    keyTakeaways: v.optional(v.array(v.string())),
    openQuestions: v.optional(v.array(v.string())),
    topics: v.optional(
      v.array(
        v.object({
          title: v.string(),
          summary: v.string(),
          startMs: v.optional(v.number()),
        }),
      ),
    ),
    processingStartedAt: v.optional(v.number()),
    completedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_org", ["organizationId"])
    .index("by_org_status", ["organizationId", "status"])
    .index("by_org_createdAt", ["organizationId", "createdAt"])
    .index("by_assembly_id", ["assemblyTranscriptId"])
    .searchIndex("search_meetings", {
      searchField: "title",
      filterFields: ["organizationId", "status"],
    }),

  utterances: defineTable({
    meetingId: v.id("meetings"),
    organizationId: v.string(),
    speaker: v.string(),
    text: v.string(),
    startMs: v.number(),
    endMs: v.number(),
    confidence: v.optional(v.number()),
    orderIndex: v.number(),
  })
    .index("by_meeting_order", ["meetingId", "orderIndex"])
    .index("by_org", ["organizationId"])
    .searchIndex("search_utterances", {
      searchField: "text",
      filterFields: ["organizationId", "meetingId"],
    }),

  decisions: defineTable({
    meetingId: v.id("meetings"),
    organizationId: v.string(),
    summary: v.string(),
    rationale: v.optional(v.string()),
    speakerLabel: v.optional(v.string()),
    timestampMs: v.optional(v.number()),
    sourceQuote: v.optional(v.string()),
    confidence: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_meeting", ["meetingId"])
    .index("by_org", ["organizationId"]),

  actionItems: defineTable({
    meetingId: v.id("meetings"),
    organizationId: v.string(),
    title: v.string(),
    ownerName: v.optional(v.string()),
    assigneeUserId: v.optional(v.string()),
    dueDateLabel: v.optional(v.string()),
    priority: priorityValidator,
    status: actionItemStatusValidator,
    timestampMs: v.optional(v.number()),
    sourceQuote: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_meeting", ["meetingId"])
    .index("by_org", ["organizationId"])
    .index("by_org_status", ["organizationId", "status"]),

  workspaceActivity: defineTable({
    organizationId: v.string(),
    meetingId: v.optional(v.id("meetings")),
    actorUserId: v.string(),
    actorName: v.string(),
    event: v.string(),
    detail: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_org_createdAt", ["organizationId", "createdAt"]),
});
