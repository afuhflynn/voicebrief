import { getServerEnv } from "@/lib/env";
import type {
  ActionItem,
  DecisionExtraction,
  MeetingStatus,
  ProcessingStage,
  TranscriptUtterance,
} from "@/lib/contracts/meeting";

async function callConvexWorker<TResponse>(
  path: string,
  body: Record<string, unknown>,
): Promise<TResponse> {
  const env = getServerEnv();
  if (!env.NEXT_PUBLIC_CONVEX_SITE_URL || !env.VOICEBRIEF_INTERNAL_SECRET) {
    throw new Error(
      "Convex worker bridge requires NEXT_PUBLIC_CONVEX_SITE_URL and VOICEBRIEF_INTERNAL_SECRET.",
    );
  }

  const response = await fetch(`${env.NEXT_PUBLIC_CONVEX_SITE_URL}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-voicebrief-secret": env.VOICEBRIEF_INTERNAL_SECRET,
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(
      `Convex worker call ${path} failed (${response.status}): ${text}`,
    );
  }

  return (await response.json()) as TResponse;
}

export type WorkerAudioPayload =
  | { stale: true }
  | {
      stale: false;
      meetingId: string;
      ownerId: string;
      title: string;
      meetingDate: string;
      processingVersion: number;
      audioUrl: string;
      transcriptId?: string;
    }
  | null;

export function getAudioForProcessing(args: {
  meetingId: string;
  processingVersion: number;
}) {
  return callConvexWorker<WorkerAudioPayload>("/internal/worker/audio", args);
}

export function updateProcessingState(args: {
  meetingId: string;
  processingVersion: number;
  status: MeetingStatus;
  stage: ProcessingStage;
  inngestEventId?: string;
  transcriptId?: string;
  errorMessage?: string;
}) {
  return callConvexWorker<{ updated: boolean; reason?: string }>(
    "/internal/worker/state",
    args,
  );
}

export function saveTranscriptToConvex(args: {
  meetingId: string;
  processingVersion: number;
  transcriptId: string;
  transcriptText: string;
  durationMs?: number;
  utterances: TranscriptUtterance[];
}) {
  return callConvexWorker<{ saved: boolean; utteranceCount?: number }>(
    "/internal/worker/transcript",
    args,
  );
}

export function finalizeIntelligenceInConvex(args: {
  meetingId: string;
  processingVersion: number;
  summary: string;
  decisions: DecisionExtraction[];
  actionItems: ActionItem[];
}) {
  return callConvexWorker<{
    finalized: boolean;
    decisionsSaved?: number;
    actionItemsSaved?: number;
  }>("/internal/worker/finalize", args);
}

export function findMeetingByTranscriptId(transcriptId: string) {
  return callConvexWorker<{
    meetingId: string;
    ownerId: string;
    processingVersion: number;
    status: MeetingStatus;
  } | null>("/internal/worker/by-transcript", { transcriptId });
}
