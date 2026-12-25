import { v, ConvexError } from "convex/values";
import { mutation, query } from "./_generated/server";
import { assertMeetingOwner, requireUserId } from "./lib/auth";
import { decisionStatusValidator } from "./schema";

export const listByMeeting = query({
  args: {
    meetingId: v.id("meetings"),
  },
  handler: async (ctx, args) => {
    const { meeting } = await assertMeetingOwner(ctx, args.meetingId);
    return ctx.db
      .query("decisions")
      .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
      .order("asc")
      .collect();
  },
});

export const updateStatus = mutation({
  args: {
    decisionId: v.id("decisions"),
    status: decisionStatusValidator,
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const decision = await ctx.db.get(args.decisionId);
    if (!decision) {
      throw new ConvexError({ code: "NOT_FOUND", message: "Decision not found." });
    }
    if (decision.ownerId !== userId) {
      throw new ConvexError({ code: "FORBIDDEN", message: "Access denied." });
    }

    await ctx.db.patch(decision._id, { status: args.status });
    return { decisionId: decision._id, status: args.status };
  },
});
