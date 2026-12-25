import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { ConvexError } from "convex/values";

type DbCtx = QueryCtx | MutationCtx;

export async function requireUserId(ctx: DbCtx): Promise<string> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new ConvexError({
      code: "UNAUTHENTICATED",
      message: "You must be signed in to access VoiceBrief.",
    });
  }
  return identity.subject;
}

export async function assertMeetingOwner(
  ctx: DbCtx,
  meetingId: Id<"meetings">,
): Promise<{ userId: string; meeting: Doc<"meetings"> }> {
  const userId = await requireUserId(ctx);
  const meeting = await ctx.db.get(meetingId);

  if (!meeting) {
    throw new ConvexError({
      code: "NOT_FOUND",
      message: "Meeting not found.",
    });
  }

  if (meeting.ownerId !== userId) {
    throw new ConvexError({
      code: "FORBIDDEN",
      message: "You do not have permission to access this meeting.",
    });
  }

  return { userId, meeting };
}

export function timingSafeEqualString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}
