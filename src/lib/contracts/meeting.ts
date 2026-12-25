import { z } from "zod";

export const MeetingStatusSchema = z.enum([
  "uploaded",
  "transcribing",
  "transcribed",
  "analyzing",
  "ready",
  "failed",
]);
export type MeetingStatus = z.infer<typeof MeetingStatusSchema>;

export const DecisionStatusSchema = z.enum(["accepted", "rejected"]);
export type DecisionStatus = z.infer<typeof DecisionStatusSchema>;

export const ActionItemPrioritySchema = z.enum(["low", "medium", "high"]);
export type ActionItemPriority = z.infer<typeof ActionItemPrioritySchema>;

export const ActionItemStatusSchema = z.enum([
  "suggested",
  "approved",
  "in_progress",
  "completed",
  "rejected",
]);
export type ActionItemStatus = z.infer<typeof ActionItemStatusSchema>;

export const ProcessingStageSchema = z.enum([
  "queued",
  "fetching_audio",
  "transcribing",
  "analyzing",
  "finalizing",
  "completed",
  "failed",
]);
export type ProcessingStage = z.infer<typeof ProcessingStageSchema>;

export const UtteranceSchema = z.object({
  externalId: z.string().min(1),
  speakerId: z.string().min(1),
  text: z.string().min(1),
  startMs: z.number().int().nonnegative(),
  endMs: z.number().int().nonnegative(),
  confidence: z.number().min(0).max(1).optional(),
});
export type TranscriptUtterance = z.infer<typeof UtteranceSchema>;

export const DecisionExtractionSchema = z.object({
  title: z.string().min(1).max(160),
  description: z.string().min(1).max(600),
  evidenceUtteranceIds: z.array(z.string().min(1)).min(1),
});
export type DecisionExtraction = z.infer<typeof DecisionExtractionSchema>;

export const ActionItemSchema = z.object({
  title: z.string().min(1).max(160),
  description: z.string().max(800),
  assigneeName: z.string().min(1).max(100).nullable(),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected ISO date YYYY-MM-DD")
    .nullable(),
  originalDeadlineText: z.string().max(120).nullable(),
  priority: ActionItemPrioritySchema,
  evidenceUtteranceIds: z.array(z.string().min(1)).min(1),
});
export type ActionItem = z.infer<typeof ActionItemSchema>;

export const MeetingAnalysisSchema = z.object({
  summary: z.string().min(1).max(1600),
  decisions: z.array(DecisionExtractionSchema),
  actionItems: z.array(ActionItemSchema),
  ungroundedWarnings: z.array(z.string()).default([]),
});
export type MeetingAnalysis = z.infer<typeof MeetingAnalysisSchema>;

export const ALLOWED_AUDIO_EXTENSIONS = [
  ".mp3",
  ".m4a",
  ".wav",
  ".webm",
  ".ogg",
  ".flac",
] as const;

export const ALLOWED_AUDIO_MIME_TYPES = [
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
] as const;

export const MAX_AUDIO_SIZE_BYTES = 100 * 1024 * 1024;

export const QueueMeetingProcessingInputSchema = z.object({
  meetingId: z.string().min(1),
  processingVersion: z.number().int().positive(),
});
export type QueueMeetingProcessingInput = z.infer<
  typeof QueueMeetingProcessingInputSchema
>;

export const CreateMeetingFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Enter a meeting title (at least 2 characters).")
    .max(140, "Meeting title must be 140 characters or fewer."),
  meetingDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal("")),
});
export type CreateMeetingFormValues = z.infer<typeof CreateMeetingFormSchema>;

export const EditActionItemFormSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(160),
  description: z.string().trim().max(800),
  assigneeName: z.string().trim().max(100),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format.")
    .optional()
    .or(z.literal("")),
  priority: ActionItemPrioritySchema,
  status: ActionItemStatusSchema,
});
export type EditActionItemFormValues = z.infer<typeof EditActionItemFormSchema>;

export const AssemblyAIWebhookSchema = z.object({
  transcript_id: z.string().min(1),
  status: z.enum(["completed", "error"]),
});
export type AssemblyAIWebhookPayload = z.infer<typeof AssemblyAIWebhookSchema>;

/**
 * Strips hallucinated utterance IDs and flags ungrounded extractions.
 * Guarantees every persisted decision and action item only references real transcript rows.
 */
export function groundMeetingAnalysis(
  raw: Omit<MeetingAnalysis, "ungroundedWarnings">,
  validUtteranceIds: ReadonlySet<string>,
): MeetingAnalysis {
  const warnings: string[] = [];

  const decisions = raw.decisions
    .map((decision) => {
      const verified = [
        ...new Set(
          decision.evidenceUtteranceIds.filter((id) =>
            validUtteranceIds.has(id),
          ),
        ),
      ];
      if (verified.length === 0) {
        warnings.push(
          `Decision "${decision.title}" dropped: no valid utterance evidence IDs.`,
        );
        return null;
      }
      if (verified.length < decision.evidenceUtteranceIds.length) {
        warnings.push(
          `Decision "${decision.title}" had unverified utterance IDs removed.`,
        );
      }
      return { ...decision, evidenceUtteranceIds: verified };
    })
    .filter((item): item is DecisionExtraction => item !== null);

  const actionItems = raw.actionItems
    .map((item) => {
      const verified = [
        ...new Set(
          item.evidenceUtteranceIds.filter((id) => validUtteranceIds.has(id)),
        ),
      ];
      if (verified.length === 0) {
        warnings.push(
          `Action item "${item.title}" dropped: no valid utterance evidence IDs.`,
        );
        return null;
      }
      if (verified.length < item.evidenceUtteranceIds.length) {
        warnings.push(
          `Action item "${item.title}" had unverified utterance IDs removed.`,
        );
      }
      return {
        ...item,
        assigneeName:
          item.assigneeName && item.assigneeName.trim().length > 0
            ? item.assigneeName.trim()
            : null,
        originalDeadlineText:
          item.originalDeadlineText &&
          item.originalDeadlineText.trim().length > 0
            ? item.originalDeadlineText.trim()
            : null,
        evidenceUtteranceIds: verified,
      };
    })
    .filter((item): item is ActionItem => item !== null);

  return {
    summary: raw.summary.trim(),
    decisions,
    actionItems,
    ungroundedWarnings: warnings,
  };
}
