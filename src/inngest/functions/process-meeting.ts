import { AssemblyAI } from "assemblyai";
import { inngest } from "@/inngest/client";
import { meetingProcessingRequested } from "@/inngest/events";
import {
  finalizeIntelligenceInConvex,
  getAudioForProcessing,
  saveTranscriptToConvex,
  updateProcessingState,
} from "@/lib/convex-server";
import { getServerEnv } from "@/lib/env";
import { captureError } from "@/lib/sentry";
import type { TranscriptUtterance } from "@/lib/contracts/meeting";
import { mastra } from "@/mastra";

export const processMeeting = inngest.createFunction(
  {
    id: "process-meeting",
    retries: 3,
    triggers: [meetingProcessingRequested],
  },
  async ({ event, step }) => {
    const { meetingId, processingVersion } = event.data;
    const env = getServerEnv();

    try {
      // Step 1: Retrieve short-lived protected audio metadata from Convex
      const audioMeta = await step.run("fetch-audio-metadata", async () => {
        await updateProcessingState({
          meetingId,
          processingVersion,
          status: "transcribing",
          stage: "fetching_audio",
          inngestEventId: event.id,
        });
        return getAudioForProcessing({ meetingId, processingVersion });
      });

      if (!audioMeta || audioMeta.stale) {
        return { skipped: true, reason: audioMeta?.stale ? "stale_version" : "not_found" };
      }

      // Step 2: Submit & retrieve speaker-diarized transcript from AssemblyAI
      const transcriptResult = await step.run("transcribe-audio", async () => {
        if (!env.ASSEMBLYAI_API_KEY) {
          throw new Error("ASSEMBLYAI_API_KEY is not configured.");
        }

        const client = new AssemblyAI({ apiKey: env.ASSEMBLYAI_API_KEY });
        const transcript = await client.transcripts.transcribe({
          audio: audioMeta.audioUrl,
          speaker_labels: true,
        });

        if (transcript.status === "error") {
          throw new Error(transcript.error ?? "AssemblyAI transcription failed.");
        }

        await updateProcessingState({
          meetingId,
          processingVersion,
          status: "transcribing",
          stage: "transcribing",
          transcriptId: transcript.id,
        });

        const utterances: TranscriptUtterance[] = (transcript.utterances ?? []).map(
          (utt, idx) => ({
            externalId: `utt_${String(idx + 1).padStart(3, "0")}`,
            speakerId: utt.speaker ?? "A",
            text: utt.text,
            startMs: Math.max(0, Math.round(utt.start)),
            endMs: Math.max(0, Math.round(utt.end)),
            confidence:
              typeof utt.confidence === "number" ? utt.confidence : undefined,
          }),
        );

        const fallbackUtterances: TranscriptUtterance[] =
          utterances.length > 0
            ? utterances
            : transcript.text
              ? [
                  {
                    externalId: "utt_001",
                    speakerId: "A",
                    text: transcript.text,
                    startMs: 0,
                    endMs: Math.max(0, Math.round((transcript.audio_duration ?? 0) * 1000)),
                  },
                ]
              : [];

        const durationMs =
          typeof transcript.audio_duration === "number"
            ? Math.round(transcript.audio_duration * 1000)
            : undefined;

        await saveTranscriptToConvex({
          meetingId,
          processingVersion,
          transcriptId: transcript.id,
          transcriptText: transcript.text ?? "",
          durationMs,
          utterances: fallbackUtterances,
        });

        return {
          transcriptId: transcript.id,
          utterances: fallbackUtterances,
        };
      });

      if (transcriptResult.utterances.length === 0) {
        throw new Error("No spoken utterances were detected in this recording.");
      }

      // Step 3: Run structured Mastra meeting intelligence workflow
      const analysis = await step.run("analyze-meeting-mastra", async () => {
        await updateProcessingState({
          meetingId,
          processingVersion,
          status: "analyzing",
          stage: "analyzing",
        });

        const workflow = mastra.getWorkflow("meetingInsightsWorkflow");
        const run = await workflow.createRun();
        const result = await run.start({
          inputData: {
            meetingId,
            title: audioMeta.title,
            meetingDate: audioMeta.meetingDate,
            utterances: transcriptResult.utterances,
          },
        });

        if (result.status !== "success") {
          throw new Error(`Mastra workflow did not succeed: ${result.status}`);
        }

        return result.result;
      });

      // Step 4: Validate and persist grounded results in Convex (idempotent)
      const finalized = await step.run("finalize-meeting", async () => {
        await updateProcessingState({
          meetingId,
          processingVersion,
          status: "analyzing",
          stage: "finalizing",
        });

        return finalizeIntelligenceInConvex({
          meetingId,
          processingVersion,
          summary: analysis.summary,
          decisions: analysis.decisions,
          actionItems: analysis.actionItems,
        });
      });

      return {
        ok: true,
        meetingId,
        processingVersion,
        transcriptId: transcriptResult.transcriptId,
        warnings: analysis.ungroundedWarnings,
        finalized,
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unexpected processing failure.";
      captureError(error, {
        meetingId,
        processingVersion,
        inngestEventId: event.id,
      });

      await updateProcessingState({
        meetingId,
        processingVersion,
        status: "failed",
        stage: "failed",
        errorMessage: message,
      });

      throw error;
    }
  },
);
