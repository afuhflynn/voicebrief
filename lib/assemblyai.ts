import { AssemblyAI } from "assemblyai";

export function getAssemblyAIClient(): AssemblyAI {
  const apiKey = process.env.ASSEMBLYAI_API_KEY;
  if (!apiKey) {
    throw new Error("ASSEMBLYAI_API_KEY is not configured.");
  }
  return new AssemblyAI({ apiKey });
}

export interface NormalizedUtterance {
  speaker: string;
  text: string;
  startMs: number;
  endMs: number;
  confidence?: number;
}

export async function submitTranscriptionJob(audioUrl: string) {
  const client = getAssemblyAIClient();
  const webhookBase = process.env.APP_URL?.replace(/\/+$/, "");
  const webhookSecret = process.env.ASSEMBLYAI_WEBHOOK_SECRET;

  if (!webhookBase) {
    throw new Error(
      "APP_URL is required to build the AssemblyAI completion webhook URL.",
    );
  }
  if (!webhookSecret) {
    throw new Error(
      "ASSEMBLYAI_WEBHOOK_SECRET is required for AssemblyAI completion webhooks.",
    );
  }

  const transcript = await client.transcripts.submit({
    audio: audioUrl,
    speech_models: ["assemblyai-stt-3-7"],
    speaker_labels: true,
    language_detection: true,
    punctuate: true,
    format_text: true,
    // AssemblyAI-STT-3.7 keeps disfluencies by default; remove filler and
    // repetitions so downstream quotes and extraction stay clean.
    disfluencies: false,
    webhook_url: `${webhookBase}/api/webhooks/assemblyai`,
    webhook_auth_header_name: "x-voicebrief-webhook-secret",
    webhook_auth_header_value: webhookSecret,
  });

  return {
    id: transcript.id,
    status: transcript.status,
  };
}

export async function getTranscriptionResult(transcriptId: string) {
  const client = getAssemblyAIClient();
  const transcript = await client.transcripts.get(transcriptId);

  const utterances: NormalizedUtterance[] = (transcript.utterances ?? []).map(
    (u) => ({
      speaker: `Speaker ${u.speaker}`,
      text: u.text,
      startMs: u.start,
      endMs: u.end,
      confidence: typeof u.confidence === "number" ? u.confidence : undefined,
    }),
  );

  const uniqueSpeakers = new Set(utterances.map((u) => u.speaker));

  return {
    id: transcript.id,
    status: transcript.status,
    error: transcript.error ?? undefined,
    text: transcript.text ?? "",
    languageCode: transcript.language_code ?? undefined,
    durationSeconds:
      typeof transcript.audio_duration === "number"
        ? transcript.audio_duration
        : undefined,
    speakerCount: uniqueSpeakers.size || (transcript.text ? 1 : 0),
    utterances,
  };
}
