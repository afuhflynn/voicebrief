import type { MeetingInsights, MeetingStatus } from "@/lib/contracts/meeting";

function getConvexWorkerConfig() {
  const siteUrl = process.env.NEXT_PUBLIC_CONVEX_SITE_URL;
  const secret = process.env.INTERNAL_API_SECRET;
  if (!siteUrl || !secret) {
    throw new Error(
      "Missing NEXT_PUBLIC_CONVEX_SITE_URL or INTERNAL_API_SECRET for worker callbacks.",
    );
  }
  return { siteUrl: siteUrl.replace(/\/+$/, ""), secret };
}

async function postInternal<T>(
  path: string,
  body: Record<string, unknown>,
): Promise<T> {
  const { siteUrl, secret } = getConvexWorkerConfig();
  const res = await fetch(`${siteUrl}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${secret}`,
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Convex internal call ${path} failed (${res.status}): ${text}`,
    );
  }
  return (await res.json()) as T;
}

export interface WorkerMeetingRecord {
  meeting: {
    _id: string;
    organizationId: string;
    title: string;
    fileName: string;
    status: MeetingStatus;
    assemblyTranscriptId?: string;
    fullTranscriptText?: string;
  };
  audioUrl: string | null;
}

export async function getMeetingForWorker(
  meetingId: string,
): Promise<WorkerMeetingRecord> {
  return postInternal<WorkerMeetingRecord>("/internal/meetings/get", {
    meetingId,
  });
}

export async function getMeetingByTranscriptId(
  transcriptId: string,
): Promise<WorkerMeetingRecord["meeting"] | null> {
  const result = await postInternal<{
    meeting: WorkerMeetingRecord["meeting"] | null;
  }>("/internal/meetings/by-transcript", { transcriptId });
  return result.meeting;
}

export async function updateMeetingWorkerStatus(input: {
  meetingId: string;
  status: MeetingStatus;
  progressStep?: string;
  assemblyTranscriptId?: string;
  errorMessage?: string;
}) {
  return postInternal<{ ok: true }>("/internal/meetings/status", input);
}

export async function saveMeetingTranscript(input: {
  meetingId: string;
  assemblyTranscriptId: string;
  fullTranscriptText: string;
  languageCode?: string;
  durationSeconds?: number;
  speakerCount?: number;
  utterances: {
    speaker: string;
    text: string;
    startMs: number;
    endMs: number;
    confidence?: number;
  }[];
}) {
  return postInternal<{ ok: true; utteranceCount: number }>(
    "/internal/meetings/transcript",
    input,
  );
}

export async function saveMeetingInsights(
  meetingId: string,
  insights: MeetingInsights,
) {
  return postInternal<{
    ok: true;
    decisionCount: number;
    actionItemCount: number;
  }>("/internal/meetings/insights", {
    meetingId,
    ...insights,
  });
}

export async function markMeetingWorkerFailed(
  meetingId: string,
  errorMessage: string,
) {
  return postInternal<{ ok: true }>("/internal/meetings/fail", {
    meetingId,
    errorMessage,
  });
}
