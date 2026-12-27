import { v } from "convex/values";
import { query } from "./_generated/server";
import { requireWorkspaceMember } from "./lib/auth";

export const listDecisions = query({
  args: {
    organizationId: v.optional(v.string()),
    meetingId: v.optional(v.id("meetings")),
  },
  handler: async (ctx, args) => {
    const workspace = await requireWorkspaceMember(ctx, args.organizationId);
    const { meetingId } = args;
    const rows = meetingId
      ? await ctx.db
          .query("decisions")
          .withIndex("by_meeting", (q) => q.eq("meetingId", meetingId))
          .collect()
      : await ctx.db
          .query("decisions")
          .withIndex("by_org", (q) =>
            q.eq("organizationId", workspace.organizationId),
          )
          .collect();

    return rows.filter((r) => r.organizationId === workspace.organizationId);
  },
});
