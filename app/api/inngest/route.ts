import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import { handleTranscriptionWebhookFunction } from "@/inngest/functions/handle-transcription-webhook";
import { processMeetingFunction } from "@/inngest/functions/process-meeting";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [processMeetingFunction, handleTranscriptionWebhookFunction],
});
