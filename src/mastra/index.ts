import { Mastra } from "@mastra/core";
import { meetingAnalystAgent } from "@/mastra/agents/meeting-analyst";
import { meetingInsightsWorkflow } from "@/mastra/workflows/meeting-insights";

export const mastra = new Mastra({
  agents: {
    meetingAnalystAgent,
  },
  workflows: {
    meetingInsightsWorkflow,
  },
});
