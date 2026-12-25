import { createStep, createWorkflow } from "@mastra/core/workflows";
import { groundMeetingAnalysis } from "@/lib/contracts/meeting";
import { formatMs, formatSpeakerLabel } from "@/lib/utils";
import { meetingAnalystAgent } from "@/mastra/agents/meeting-analyst";
import {
  MeetingAnalysisSchema,
  MeetingWorkflowInputSchema,
  NormalizedTranscriptSchema,
  RawExtractionSchema,
} from "@/mastra/schemas/meeting-insights";

const normalizeTranscriptStep = createStep({
  id: "normalize-transcript",
  inputSchema: MeetingWorkflowInputSchema,
  outputSchema: NormalizedTranscriptSchema,
  execute: async ({ inputData }) => {
    const speakers = new Set<string>();
    const validUtteranceIds: string[] = [];

    const lines = inputData.utterances.map((utt) => {
      speakers.add(utt.speakerId);
      validUtteranceIds.push(utt.externalId);
      return `[${utt.externalId}] [${formatSpeakerLabel(utt.speakerId)}] (${formatMs(utt.startMs)}): ${utt.text.trim()}`;
    });

    return {
      meetingId: inputData.meetingId,
      title: inputData.title,
      meetingDate: inputData.meetingDate,
      formattedTranscript: lines.join("\n"),
      validUtteranceIds,
      speakerCount: speakers.size,
    };
  },
});

const extractIntelligenceStep = createStep({
  id: "extract-meeting-intelligence",
  inputSchema: NormalizedTranscriptSchema,
  outputSchema: MeetingAnalysisSchema,
  execute: async ({ inputData }) => {
    const prompt = [
      `Meeting title: ${inputData.title}`,
      `Meeting date: ${inputData.meetingDate}`,
      `Speakers detected: ${inputData.speakerCount}`,
      "",
      "Transcript:",
      inputData.formattedTranscript,
      "",
      "Extract:",
      "- summary: a concise 2-4 sentence factual executive summary.",
      "- decisions: concrete agreed outcomes or conclusions, each citing evidenceUtteranceIds.",
      "- actionItems: candidate tasks requiring human approval, each citing evidenceUtteranceIds, with assigneeName/dueDate set to null when not clearly established.",
    ].join("\n");

    const response = await meetingAnalystAgent.generate(prompt, {
      structuredOutput: {
        schema: RawExtractionSchema,
      },
    });

    const parsed = RawExtractionSchema.parse(response.object);
    return groundMeetingAnalysis(parsed, new Set(inputData.validUtteranceIds));
  },
});

export const meetingInsightsWorkflow = createWorkflow({
  id: "meeting-insights-workflow",
  inputSchema: MeetingWorkflowInputSchema,
  outputSchema: MeetingAnalysisSchema,
})
  .then(normalizeTranscriptStep)
  .then(extractIntelligenceStep)
  .commit();
