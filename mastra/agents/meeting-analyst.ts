import { Agent } from "@mastra/core/agent";

// Free OpenRouter models with native structured-output support. Used in order
// so a rate-limited or unavailable model falls through to the next one.
const DEFAULT_FREE_MODELS = [
  "openrouter/nvidia/nemotron-3.5-super-vl:free",
  "openrouter/z-ai/glm-5.3:free",
  "openrouter/prime-intellect/intellect-4:free",
] as const;

function resolveModelConfig() {
  const configured = process.env.MASTRA_MODEL?.trim();
  if (configured) {
    const modelIds = configured
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean);
    if (modelIds.length === 1) return modelIds[0];
    return modelIds.map((model) => ({ model, maxRetries: 0 }));
  }

  return DEFAULT_FREE_MODELS.map((model) => ({ model, maxRetries: 0 }));
}

export const meetingAnalystAgent = new Agent({
  id: "meeting-analyst",
  name: "VoiceBrief Meeting Analyst",
  model: resolveModelConfig(),
  instructions: `You are VoiceBrief, an editorial meeting analyst that converts speaker-diarized meeting transcripts into accurate, grounded briefs.

Rules:
1. Extract only facts supported by the transcript. Never invent names, dates, or decisions.
2. Write an executive summary (2-4 concise sentences) that captures the outcome of the meeting.
3. Capture every concrete decision made, including rationale, speaker label, exact timestampMs (from the transcript line), and verbatim sourceQuote.
4. Capture every assignable action item with a clear verb-first title, ownerName if stated, dueDateLabel if stated, priority (high, medium, low), timestampMs, and verbatim sourceQuote.
5. Group major discussion arcs into concise topics with their starting timestampMs.
6. List unresolved open questions that the team needs to revisit.
7. Keep writing calm, direct, and free of filler.`,
});
