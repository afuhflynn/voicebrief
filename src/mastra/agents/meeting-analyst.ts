import { Agent } from "@mastra/core/agent";

const modelId = process.env.VOICEBRIEF_MASTRA_MODEL ?? "openai/gpt-4o-mini";

export const meetingAnalystAgent = new Agent({
  id: "voicebrief-meeting-analyst",
  name: "VoiceBrief Meeting Analyst",
  instructions: [
    "You are VoiceBrief's structured meeting intelligence analyst.",
    "Analyze timestamped, speaker-labelled transcript utterances.",
    "Every utterance line starts with its exact ID in brackets, e.g. [utt_001] [Speaker A] (00:04).",
    "Strict rules:",
    "1. NEVER invent an owner/assignee. If ownership is ambiguous or unassigned, set assigneeName to null.",
    "2. NEVER invent a calendar date. Only populate dueDate (YYYY-MM-DD) when the meeting date provides enough context to resolve the spoken phrase; otherwise set dueDate to null.",
    "3. Keep originalDeadlineText as the exact spoken phrase when present, or null.",
    "4. Every decision and action item MUST cite at least one valid utterance ID from the provided transcript inside evidenceUtteranceIds.",
    "5. Write concise, factual summaries and clear imperative action item titles.",
  ].join("\n"),
  model: modelId,
});
