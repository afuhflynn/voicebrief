import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const meetingStatusValidator = v.union(
  v.literal("uploaded"),
  v.literal("transcribing"),
  v.literal("transcribed"),
  v.literal("analyzing"),
  v.literal("ready"),
  v.literal("failed"),
);

export const decisionStatusValidator = v.union(
  v.literal("accepted"),
  v.literal("rejected"),
);

export const actionItemPriorityValidator = v.union(
  v.literal("low"),
  v.literal("medium"),
  v.literal("high"),
);

export const actionItemStatusValidator = v.union(
  v.literal("suggested"),
  v.literal("approved"),
  v.literal("in_progress"),
  v.literal("completed"),
  v.literal("rejected"),
);

export const processingStageValidator = v.union(
  v.literal("queued"),
  v.literal("fetching_audio"),
  v.literal("transcribing"),
  v.literal("analyzing"),
  v.literal("finalizing"),
  v.literal("completed"),
  v.literal("failed"),
);

export default defineSchema({
  meetings: defineTable({
    ownerId: v.string(),
    title: v.string(),
    meetingDate: v.optional(v.string()),
    audioStorageId: v.id("_storage"),
    audioFilename: v.string(),
    audioMimeType: v.string(),
    audioSizeBytes: v.number(),
    durationMs: v.optional(v.number()),
    status: meetingStatusValidator,
    processingVersion: v.number(),
    transcriptId: v.optional(v.string()),
    transcriptText: v.optional(v.string()),
    summary: v.optional(v.string()),
    speakerCount: v.optional(v.number()),
    errorMessage: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
    processedAt: v.optional(v.number()),
  })
    .index("by_owner", ["ownerId", "createdAt"])
    .index("by_owner_status", ["ownerId", "status"])
    .index("by_transcriptId", ["transcriptId"]),

  utterances: defineTable({
    meetingId: v.id("meetings"),
    ownerId: v.string(),
    externalId: v.string(),
    speakerId: v.string(),
    text: v.string(),
    startMs: v.number(),
    endMs: v.number(),
    confidence: v.optional(v.number()),
    order: v.number(),
  })
    .index("by_meeting", ["meetingId", "order"])
    .index("by_meeting_externalId", ["meetingId", "externalId"]),

  decisions: defineTable({
    meetingId: v.id("meetings"),
    ownerId: v.string(),
    title: v.string(),
    description: v.string(),
    evidenceUtteranceIds: v.array(v.string()),
    status: decisionStatusValidator,
    processingVersion: v.number(),
    createdAt: v.number(),
  })
    .index("by_meeting", ["meetingId", "createdAt"])
    .index("by_owner", ["ownerId", "createdAt"]),

  actionItems: defineTable({
    meetingId: v.id("meetings"),
    ownerId: v.string(),
    title: v.string(),
    description: v.string(),
    assigneeName: v.union(v.string(), v.null()),
    dueDate: v.union(v.string(), v.null()),
    originalDeadlineText: v.union(v.string(), v.null()),
    priority: actionItemPriorityValidator,
    status: actionItemStatusValidator,
    evidenceUtteranceIds: v.array(v.string()),
    processingVersion: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_meeting", ["meetingId", "createdAt"])
    .index("by_owner", ["ownerId", "createdAt"])
    .index("by_owner_status", ["ownerId", "status"]),

  processingRuns: defineTable({
    meetingId: v.id("meetings"),
    ownerId: v.string(),
    processingVersion: v.number(),
    inngestEventId: v.optional(v.string()),
    stage: processingStageValidator,
    attempt: v.number(),
    errorMessage: v.optional(v.string()),
    startedAt: v.number(),
    finishedAt: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_meeting", ["meetingId", "startedAt"])
    .index("by_meeting_version", ["meetingId", "processingVersion"]),
});
