import { ConvexError } from "convex/values";
import type { WorkspaceRoleName } from "../../lib/auth-permissions";
import { components } from "../_generated/api";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { authComponent, createAuth } from "../auth";

type AuthedCtx = QueryCtx | MutationCtx;

export interface WorkspaceAuthContext {
  userId: string;
  userName: string;
  userEmail: string;
  organizationId: string;
  teamId: string | null;
  role: WorkspaceRoleName;
}

const VALID_ROLES = new Set<WorkspaceRoleName>([
  "owner",
  "admin",
  "member",
  "viewer",
]);

function normalizeRole(raw?: string | null): WorkspaceRoleName {
  if (!raw) return "viewer";
  // Better Auth allows comma-separated multi-roles; pick highest privilege.
  const parts = raw.split(",").map((p) => p.trim()) as WorkspaceRoleName[];
  const priority: WorkspaceRoleName[] = ["owner", "admin", "member", "viewer"];
  for (const role of priority) {
    if (parts.includes(role) && VALID_ROLES.has(role)) return role;
  }
  return "viewer";
}

export async function requireAuthenticatedUser(ctx: AuthedCtx) {
  const user = await authComponent.safeGetAuthUser(ctx);
  if (!user) {
    throw new ConvexError({
      code: "UNAUTHENTICATED",
      message: "Sign in to access this workspace.",
    });
  }
  return user;
}

/**
 * Verifies the caller has an active session and belongs to the target
 * Better Auth organization (defaults to the session's activeOrganizationId).
 */
export async function requireWorkspaceMember(
  ctx: AuthedCtx,
  explicitOrgId?: string,
): Promise<WorkspaceAuthContext> {
  const user = await requireAuthenticatedUser(ctx);
  const { auth, headers } = await authComponent.getAuth(createAuth, ctx);
  const sessionResult = await auth.api.getSession({ headers });
  const session = sessionResult?.session as
    | { activeOrganizationId?: string | null; activeTeamId?: string | null }
    | undefined;

  const organizationId = explicitOrgId ?? session?.activeOrganizationId ?? null;
  if (!organizationId) {
    throw new ConvexError({
      code: "NO_ACTIVE_WORKSPACE",
      message: "Select or create a team workspace first.",
    });
  }

  const membership = (await ctx.runQuery(
    components.betterAuth.adapter.findOne,
    {
      model: "member",
      where: [
        { field: "organizationId", operator: "eq", value: organizationId },
        { field: "userId", operator: "eq", value: user._id },
      ],
    },
  )) as { role?: string } | null;

  if (!membership) {
    throw new ConvexError({
      code: "FORBIDDEN",
      message: "You are not a member of this workspace.",
    });
  }

  return {
    userId: user._id,
    userName: user.name,
    userEmail: user.email,
    organizationId,
    teamId: session?.activeTeamId ?? null,
    role: normalizeRole(membership.role),
  };
}

export function assertRole(
  workspace: WorkspaceAuthContext,
  allowed: WorkspaceRoleName[],
  action: string,
) {
  if (!allowed.includes(workspace.role)) {
    throw new ConvexError({
      code: "FORBIDDEN",
      message: `Your workspace role (${workspace.role}) cannot ${action}.`,
    });
  }
}

export async function logActivity(
  ctx: MutationCtx,
  workspace: WorkspaceAuthContext,
  event: string,
  detail?: string,
  meetingId?: WorkspaceActivityMeetingId,
) {
  await ctx.db.insert("workspaceActivity", {
    organizationId: workspace.organizationId,
    meetingId,
    actorUserId: workspace.userId,
    actorName: workspace.userName,
    event,
    detail,
    createdAt: Date.now(),
  });
}

type WorkspaceActivityMeetingId =
  import("../_generated/dataModel").Id<"meetings">;
