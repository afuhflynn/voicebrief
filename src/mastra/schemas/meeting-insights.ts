import { z } from "zod";
import {
  ActionItemSchema,
  DecisionExtractionSchema,
  MeetingAnalysisSchema,
  UtteranceSchema,
} from "@/lib/contracts/meeting";

export const MeetingWorkflowInputSchema = z.object({
  meetingId: z.string().min(1),
  title: z.string().min(1),
  meetingDate: z.string().min(1),
  utterances: z.array(UtteranceSchema).min(1),
});

export const NormalizedTranscriptSchema = z.object({
  meetingId: z.string(),
  title: z.string(),
  meetingDate: z.string(),
  formattedTranscript: z.string(),
  validUtteranceIds: z.array(z.string()),
  speakerCount: z.number().int().nonnegative(),
});

export const RawExtractionSchema = z.object({
  summary: z.string().min(1).max(1600),
  decisions: z.array(DecisionExtractionSchema),
  actionItems: z.array(ActionItemSchema),
});

export { MeetingAnalysisSchema };
export type MeetingWorkflowInput = z.infer<typeof MeetingWorkflowInputSchema>;
export type NormalizedTranscript = z.infer<typeof NormalizedTranscriptSchema>;
export type RawExtraction = z.infer<typeof RawExtractionSchema>;
