import { Mastra } from "@mastra/core/mastra";
import { meetingAnalystAgent } from "./agents/meeting-analyst";

export const mastra = new Mastra({
  agents: {
    meetingAnalystAgent,
  },
});
