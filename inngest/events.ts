import { eventType } from "inngest";
import { z } from "zod";

export const meetingUploadedEvent = eventType("voicebrief/meeting.uploaded", {
  schema: z.object({
    meetingId: z.string().min(1),
    organizationId: z.string().min(1),
    reason: z.enum(["upload", "live_recording", "requeue"]).optional(),
  }),
});

export const transcriptionWebhookEvent = eventType(
  "voicebrief/assemblyai.completed",
  {
    schema: z.object({
      transcriptId: z.string().min(1),
      status: z.enum(["completed", "error"]),
    }),
  },
);
