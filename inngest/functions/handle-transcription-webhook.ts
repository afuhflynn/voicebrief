import { inngest } from "@/inngest/client";
import { transcriptionWebhookEvent } from "@/inngest/events";
import { getTranscriptionResult } from "@/lib/assemblyai";
import { meetingInsightsSchema } from "@/lib/contracts/meeting";
import {
  getMeetingByTranscriptId,
  markMeetingWorkerFailed,
  saveMeetingInsights,
  saveMeetingTranscript,
} from "@/lib/convex-worker";
import { formatTimestampMs } from "@/lib/utils";
import { meetingAnalystAgent } from "@/mastra/agents/meeting-analyst";

const MAX_MEETING_LOOKUP_ATTEMPTS = 6;
const MEETING_LOOKUP_DELAY = "2s";

async function failMeetingByTranscriptId(
  transcriptId: string,
  errorMessage: string,
) {
  const meeting = await getMeetingByTranscriptId(transcriptId);
  if (!meeting) return;
  await markMeetingWorkerFailed(meeting._id, errorMessage);
}

export const handleTranscriptionWebhookFunction = inngest.createFunction(
  {
    id: "handle-assemblyai-transcription-webhook",
    name: "Handle AssemblyAI Transcription Webhook",
    retries: 3,
    triggers: [transcriptionWebhookEvent],
    onFailure: async ({ event, error }) => {
      const transcriptId = event.data.event?.data?.transcriptId;
      if (typeof transcriptId !== "string" || transcriptId.length === 0) return;
      await failMeetingByTranscriptId(
        transcriptId,
        error?.message ?? "Processing pipeline failed after retries.",
      ).catch(() => {});
    },
  },
  async ({ event, step }) => {
    const { transcriptId, status } = event.data;

    // The webhook can race the submit step that persists assemblyTranscriptId
    // on the meeting; retry the lookup briefly before giving up.
    let linkedMeeting: Awaited<ReturnType<typeof getMeetingByTranscriptId>> =
      null;
    for (let attempt = 1; attempt <= MAX_MEETING_LOOKUP_ATTEMPTS; attempt++) {
      const found = await step.run(`find-meeting-${attempt}`, async () => {
        return await getMeetingByTranscriptId(transcriptId);
      });
      if (found) {
        linkedMeeting = found;
        break;
      }
      if (attempt < MAX_MEETING_LOOKUP_ATTEMPTS) {
        await step.sleep(
          `wait-for-meeting-link-${attempt}`,
          MEETING_LOOKUP_DELAY,
        );
      }
    }

    if (!linkedMeeting) {
      return {
        status: "ignored",
        reason: "meeting_not_found",
        transcriptId,
      };
    }

    const meeting = linkedMeeting;
    const meetingId = meeting._id;

    // AssemblyAI may redeliver a webhook after the pipeline already finished.
    if (
      meeting.status === "ready" &&
      meeting.assemblyTranscriptId === transcriptId
    ) {
      return {
        status: "ignored",
        reason: "already_processed",
        meetingId,
        transcriptId,
      };
    }

    // Fetch the full transcript with GET /v2/transcript/{id}; the webhook
    // payload only carries transcript_id and status.
    const transcript = await step.run(
      "fetch-assemblyai-transcript",
      async () => {
        return await getTranscriptionResult(transcriptId);
      },
    );

    if (status === "error" || transcript.status === "error") {
      const message =
        transcript.error ?? "AssemblyAI reported a transcription error.";
      await step.run("mark-transcription-error", async () => {
        await markMeetingWorkerFailed(meetingId, message);
      });
      return {
        status: "failed",
        reason: "transcription_error",
        meetingId,
        transcriptId,
      };
    }

    if (transcript.status !== "completed") {
      throw new Error(
        `AssemblyAI transcript ${transcriptId} is not completed (status: ${transcript.status}).`,
      );
    }

    // Persist utterances and full transcript to Convex idempotently.
    await step.run("save-transcript", async () => {
      return await saveMeetingTranscript({
        meetingId,
        assemblyTranscriptId: transcript.id,
        fullTranscriptText: transcript.text,
        languageCode: transcript.languageCode,
        durationSeconds: transcript.durationSeconds,
        speakerCount: transcript.speakerCount,
        utterances: transcript.utterances,
      });
    });

    // Run Mastra meeting analyst with Zod-validated structured output.
    const insights = await step.run("extract-insights-mastra", async () => {
      const formattedLines =
        transcript.utterances.length > 0
          ? transcript.utterances
              .map(
                (u) =>
                  `[${formatTimestampMs(u.startMs)} | ${u.startMs}ms] ${u.speaker}: ${u.text}`,
              )
              .join("\n")
          : transcript.text;

      const response = await meetingAnalystAgent.generate(
        `Meeting title: ${meeting.title}\n\nSpeaker-diarized transcript:\n${formattedLines}`,
        {
          structuredOutput: {
            schema: meetingInsightsSchema,
          },
        },
      );

      return meetingInsightsSchema.parse(response.object);
    });

    // Save extracted decisions, action items, topics, and summary to Convex.
    const saved = await step.run("save-insights", async () => {
      return await saveMeetingInsights(meetingId, insights);
    });

    return {
      status: "ready",
      meetingId,
      transcriptId: transcript.id,
      utteranceCount: transcript.utterances.length,
      ...saved,
    };
  },
);
