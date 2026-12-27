import { v } from "convex/values";
import { query } from "./_generated/server";
import { requireWorkspaceMember } from "./lib/auth";

export const searchUtterances = query({
  args: {
    meetingId: v.id("meetings"),
    queryText: v.string(),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) return [];
    await requireWorkspaceMember(ctx, meeting.organizationId);

    const trimmed = args.queryText.trim();
    if (!trimmed) {
      return await ctx.db
        .query("utterances")
        .withIndex("by_meeting_order", (q) => q.eq("meetingId", meeting._id))
        .collect();
    }

    return await ctx.db
      .query("utterances")
      .withSearchIndex("search_utterances", (q) =>
        q
          .search("text", trimmed)
          .eq("organizationId", meeting.organizationId)
          .eq("meetingId", meeting._id),
      )
      .take(50);
  },
});
