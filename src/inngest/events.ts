import { eventType } from "inngest";
import { z } from "zod";

export const meetingProcessingRequested = eventType(
  "meeting/processing.requested",
  {
    schema: z.object({
      meetingId: z.string().min(1),
      userId: z.string().min(1),
      processingVersion: z.number().int().positive(),
    }),
  },
);

export const transcriptionCompleted = eventType(
  "meeting/transcription.completed",
  {
    schema: z.object({
      meetingId: z.string().min(1),
      transcriptId: z.string().min(1),
      processingVersion: z.number().int().positive(),
      status: z.enum(["completed", "error"]),
    }),
  },
);
