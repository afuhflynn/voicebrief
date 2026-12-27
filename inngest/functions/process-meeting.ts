import { inngest } from "@/inngest/client";
import { meetingUploadedEvent } from "@/inngest/events";
import { submitTranscriptionJob } from "@/lib/assemblyai";
import {
  getMeetingForWorker,
  markMeetingWorkerFailed,
  updateMeetingWorkerStatus,
} from "@/lib/convex-worker";

export const processMeetingFunction = inngest.createFunction(
  {
    id: "process-meeting-audio",
    name: "Process Meeting Audio (AssemblyAI submission)",
    retries: 3,
    triggers: [meetingUploadedEvent],
    onFailure: async ({ event, error }) => {
      const meetingId = event.data.event?.data?.meetingId;
      if (typeof meetingId === "string" && meetingId.length > 0) {
        await markMeetingWorkerFailed(
          meetingId,
          error?.message ?? "Processing pipeline failed after retries.",
        ).catch(() => {});
      }
    },
  },
  async ({ event, step }) => {
    const { meetingId } = event.data;

    // 1. Load meeting & short-lived storage URL via private Convex HTTP action.
    const record = await step.run("load-meeting", async () => {
      return await getMeetingForWorker(meetingId);
    });

    const audioUrl = record.audioUrl;
    if (!audioUrl) {
      await step.run("mark-missing-audio", async () => {
        await markMeetingWorkerFailed(
          meetingId,
          "No audio file was found in storage for this meeting.",
        );
      });
      return { status: "failed", reason: "missing_audio" };
    }

    // 2. Submit audio to AssemblyAI for speaker-diarized transcription.
    // Completion is delivered by webhook and handled by
    // handleTranscriptionWebhookFunction.
    const submitted = await step.run("submit-assemblyai", async () => {
      await updateMeetingWorkerStatus({
        meetingId,
        status: "transcribing",
        progressStep: "Submitting audio to AssemblyAI for diarization",
      });
      const job = await submitTranscriptionJob(audioUrl);
      await updateMeetingWorkerStatus({
        meetingId,
        status: "transcribing",
        progressStep: "Transcribing audio with speaker labels",
        assemblyTranscriptId: job.id,
      });
      return job;
    });

    return {
      status: "submitted",
      meetingId,
      transcriptId: submitted.id,
    };
  },
);
