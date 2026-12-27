import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { assertRole, logActivity, requireWorkspaceMember } from "./lib/auth";
import { actionItemStatusValidator, priorityValidator } from "./schema";

export const listActionItems = query({
  args: {
    organizationId: v.optional(v.string()),
    status: v.optional(actionItemStatusValidator),
    meetingId: v.optional(v.id("meetings")),
  },
  handler: async (ctx, args) => {
    const workspace = await requireWorkspaceMember(ctx, args.organizationId);

    const { meetingId, status } = args;
    const items = meetingId
      ? await ctx.db
          .query("actionItems")
          .withIndex("by_meeting", (q) => q.eq("meetingId", meetingId))
          .collect()
      : status
        ? await ctx.db
            .query("actionItems")
            .withIndex("by_org_status", (q) =>
              q
                .eq("organizationId", workspace.organizationId)
                .eq("status", status),
            )
            .collect()
        : await ctx.db
            .query("actionItems")
            .withIndex("by_org", (q) =>
              q.eq("organizationId", workspace.organizationId),
            )
            .collect();

    const scoped = items.filter(
      (i) => i.organizationId === workspace.organizationId,
    );

    const meetingIds = Array.from(new Set(scoped.map((i) => i.meetingId)));
    const meetings = await Promise.all(meetingIds.map((id) => ctx.db.get(id)));
    const titleMap = new Map<string, string>();
    for (const m of meetings) {
      if (m && m.organizationId === workspace.organizationId) {
        titleMap.set(m._id, m.title);
      }
    }

    return scoped
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((item) => ({
        ...item,
        meetingTitle: titleMap.get(item.meetingId) ?? "Untitled meeting",
      }));
  },
});

export const createActionItem = mutation({
  args: {
    meetingId: v.id("meetings"),
    title: v.string(),
    ownerName: v.optional(v.string()),
    dueDateLabel: v.optional(v.string()),
    priority: v.optional(priorityValidator),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Meeting not found.",
      });
    }
    const workspace = await requireWorkspaceMember(ctx, meeting.organizationId);
    assertRole(workspace, ["owner", "admin", "member"], "create action items");

    const now = Date.now();
    const id = await ctx.db.insert("actionItems", {
      meetingId: meeting._id,
      organizationId: workspace.organizationId,
      title: args.title.trim(),
      ownerName: args.ownerName?.trim() || undefined,
      dueDateLabel: args.dueDateLabel?.trim() || undefined,
      priority: args.priority ?? "medium",
      status: "open",
      createdAt: now,
      updatedAt: now,
    });

    await logActivity(
      ctx,
      workspace,
      "action_item.created",
      args.title.trim(),
      meeting._id,
    );

    return id;
  },
});

export const updateActionItem = mutation({
  args: {
    actionItemId: v.id("actionItems"),
    title: v.optional(v.string()),
    ownerName: v.optional(v.string()),
    dueDateLabel: v.optional(v.string()),
    priority: v.optional(priorityValidator),
    status: v.optional(actionItemStatusValidator),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.actionItemId);
    if (!existing) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Action item not found.",
      });
    }
    const workspace = await requireWorkspaceMember(
      ctx,
      existing.organizationId,
    );
    assertRole(workspace, ["owner", "admin", "member"], "update action items");

    await ctx.db.patch(existing._id, {
      ...(args.title !== undefined ? { title: args.title.trim() } : {}),
      ...(args.ownerName !== undefined
        ? { ownerName: args.ownerName.trim() || undefined }
        : {}),
      ...(args.dueDateLabel !== undefined
        ? { dueDateLabel: args.dueDateLabel.trim() || undefined }
        : {}),
      ...(args.priority !== undefined ? { priority: args.priority } : {}),
      ...(args.status !== undefined ? { status: args.status } : {}),
      updatedAt: Date.now(),
    });

    if (args.status === "done" && existing.status !== "done") {
      await logActivity(
        ctx,
        workspace,
        "action_item.completed",
        existing.title,
        existing.meetingId,
      );
    }
  },
});

export const deleteActionItem = mutation({
  args: {
    actionItemId: v.id("actionItems"),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.actionItemId);
    if (!existing) return;
    const workspace = await requireWorkspaceMember(
      ctx,
      existing.organizationId,
    );
    assertRole(workspace, ["owner", "admin", "member"], "delete action items");
    await ctx.db.delete(existing._id);
  },
});
