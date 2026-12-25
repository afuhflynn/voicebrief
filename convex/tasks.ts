import { v, ConvexError } from "convex/values";
import { mutation, query } from "./_generated/server";
import { assertMeetingOwner, requireUserId } from "./lib/auth";
import { actionItemPriorityValidator, actionItemStatusValidator } from "./schema";

export const listAll = query({
  args: {
    status: v.optional(actionItemStatusValidator),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const items = args.status
      ? await ctx.db
          .query("actionItems")
          .withIndex("by_owner_status", (q) =>
            q.eq("ownerId", userId).eq("status", args.status!),
          )
          .collect()
      : await ctx.db
          .query("actionItems")
          .withIndex("by_owner", (q) => q.eq("ownerId", userId))
          .order("desc")
          .collect();

    const uniqueMeetingIds = [...new Set(items.map((item) => item.meetingId))];
    const meetings = await Promise.all(
      uniqueMeetingIds.map((id) => ctx.db.get(id)),
    );
    const titleMap = new Map<string, string>();
    for (const meeting of meetings) {
      if (meeting) titleMap.set(meeting._id, meeting.title);
    }

    return items.map((item) => ({
      ...item,
      meetingTitle: titleMap.get(item.meetingId) ?? "Untitled meeting",
    }));
  },
});

export const listByMeeting = query({
  args: {
    meetingId: v.id("meetings"),
  },
  handler: async (ctx, args) => {
    const { meeting } = await assertMeetingOwner(ctx, args.meetingId);
    return ctx.db
      .query("actionItems")
      .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
      .order("asc")
      .collect();
  },
});

export const update = mutation({
  args: {
    actionItemId: v.id("actionItems"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    assigneeName: v.optional(v.union(v.string(), v.null())),
    dueDate: v.optional(v.union(v.string(), v.null())),
    priority: v.optional(actionItemPriorityValidator),
    status: v.optional(actionItemStatusValidator),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const item = await ctx.db.get(args.actionItemId);
    if (!item) {
      throw new ConvexError({ code: "NOT_FOUND", message: "Action item not found." });
    }
    if (item.ownerId !== userId) {
      throw new ConvexError({ code: "FORBIDDEN", message: "Access denied." });
    }

    const patch: {
      title?: string;
      description?: string;
      assigneeName?: string | null;
      dueDate?: string | null;
      priority?: "low" | "medium" | "high";
      status?: "suggested" | "approved" | "in_progress" | "completed" | "rejected";
      updatedAt: number;
    } = { updatedAt: Date.now() };

    if (args.title !== undefined) {
      const trimmed = args.title.trim();
      if (!trimmed) {
        throw new ConvexError({ code: "INVALID_INPUT", message: "Title cannot be empty." });
      }
      patch.title = trimmed;
    }
    if (args.description !== undefined) patch.description = args.description.trim();
    if (args.assigneeName !== undefined) {
      patch.assigneeName = args.assigneeName ? args.assigneeName.trim() : null;
    }
    if (args.dueDate !== undefined) patch.dueDate = args.dueDate;
    if (args.priority !== undefined) patch.priority = args.priority;
    if (args.status !== undefined) patch.status = args.status;

    await ctx.db.patch(item._id, patch);
    return { actionItemId: item._id };
  },
});

export const setStatus = mutation({
  args: {
    actionItemId: v.id("actionItems"),
    status: actionItemStatusValidator,
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const item = await ctx.db.get(args.actionItemId);
    if (!item) {
      throw new ConvexError({ code: "NOT_FOUND", message: "Action item not found." });
    }
    if (item.ownerId !== userId) {
      throw new ConvexError({ code: "FORBIDDEN", message: "Access denied." });
    }

    await ctx.db.patch(item._id, {
      status: args.status,
      updatedAt: Date.now(),
    });
    return { actionItemId: item._id, status: args.status };
  },
});
