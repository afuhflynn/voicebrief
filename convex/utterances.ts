import { v } from "convex/values";
import { query } from "./_generated/server";
import { assertMeetingOwner } from "./lib/auth";

export const listByMeeting = query({
  args: {
    meetingId: v.id("meetings"),
  },
  handler: async (ctx, args) => {
    const { meeting } = await assertMeetingOwner(ctx, args.meetingId);
    return ctx.db
      .query("utterances")
      .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
      .order("asc")
      .collect();
  },
});
