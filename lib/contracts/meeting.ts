import { z } from "zod";

export const MEETING_STATUSES = [
  "recording",
  "uploading",
  "queued",
  "transcribing",
  "extracting",
  "ready",
  "failed",
] as const;

export type MeetingStatus = (typeof MEETING_STATUSES)[number];

export const AUDIO_SOURCES = ["upload", "live_recording"] as const;
export type AudioSource = (typeof AUDIO_SOURCES)[number];

export const PRIORITY_LEVELS = ["high", "medium", "low"] as const;
export type PriorityLevel = (typeof PRIORITY_LEVELS)[number];

export const ACTION_ITEM_STATUSES = ["open", "in_progress", "done"] as const;
export type ActionItemStatus = (typeof ACTION_ITEM_STATUSES)[number];

export const WORKSPACE_ROLES = ["owner", "admin", "member", "viewer"] as const;
export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number];

export const ALLOWED_AUDIO_MIME_TYPES = [
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/webm",
  "audio/ogg",
  "audio/flac",
  "video/webm",
  "video/mp4",
] as const;

export const MAX_AUDIO_BYTES = 100 * 1024 * 1024; // 100 MB

export const extractedDecisionSchema = z.object({
  summary: z.string().min(4).max(400),
  rationale: z.string().max(600).optional(),
  speakerLabel: z.string().max(80).optional(),
  timestampMs: z.number().int().nonnegative().optional(),
  sourceQuote: z.string().max(500).optional(),
  confidence: z.number().min(0).max(1).optional(),
});

export const extractedActionItemSchema = z.object({
  title: z.string().min(3).max(240),
  ownerName: z.string().max(120).optional(),
  dueDateLabel: z.string().max(80).optional(),
  priority: z.enum(PRIORITY_LEVELS).default("medium"),
  sourceQuote: z.string().max(500).optional(),
  timestampMs: z.number().int().nonnegative().optional(),
});

export const extractedTopicSchema = z.object({
  title: z.string().min(2).max(120),
  summary: z.string().min(4).max(400),
  startMs: z.number().int().nonnegative().optional(),
});

export const meetingInsightsSchema = z.object({
  executiveSummary: z.string().min(10).max(1500),
  keyTakeaways: z.array(z.string().min(3).max(300)).max(8).default([]),
  topics: z.array(extractedTopicSchema).max(10).default([]),
  decisions: z.array(extractedDecisionSchema).max(20).default([]),
  actionItems: z.array(extractedActionItemSchema).max(30).default([]),
  openQuestions: z.array(z.string().min(3).max(300)).max(10).default([]),
});

export type MeetingInsights = z.infer<typeof meetingInsightsSchema>;
export type ExtractedDecision = z.infer<typeof extractedDecisionSchema>;
export type ExtractedActionItem = z.infer<typeof extractedActionItemSchema>;
export type ExtractedTopic = z.infer<typeof extractedTopicSchema>;

export const createMeetingInputSchema = z.object({
  title: z.string().trim().min(2, "Add a meeting title").max(140),
  description: z.string().trim().max(500).optional(),
  source: z.enum(AUDIO_SOURCES),
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(120),
  fileSizeBytes: z.number().int().positive().max(MAX_AUDIO_BYTES),
  durationSeconds: z.number().nonnegative().optional(),
});

export const roleCanEditMeetings = (role?: string | null): boolean =>
  role === "owner" || role === "admin" || role === "member";

export const roleCanManageTeam = (role?: string | null): boolean =>
  role === "owner" || role === "admin";
