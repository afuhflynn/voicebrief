import { createAccessControl } from "better-auth/plugins/access";
import {
  adminAc,
  defaultStatements,
  memberAc,
  ownerAc,
} from "better-auth/plugins/organization/access";

/**
 * VoiceBrief workspace permission statements built on Better Auth's
 * organization access control system.
 */
export const workspaceStatements = {
  ...defaultStatements,
  meeting: ["create", "read", "update", "delete", "record", "process"],
  actionItem: ["create", "read", "update", "delete", "assign"],
} as const;

export const workspaceAc = createAccessControl(workspaceStatements);

export const ownerRole = workspaceAc.newRole({
  ...ownerAc.statements,
  meeting: ["create", "read", "update", "delete", "record", "process"],
  actionItem: ["create", "read", "update", "delete", "assign"],
});

export const adminRole = workspaceAc.newRole({
  ...adminAc.statements,
  meeting: ["create", "read", "update", "delete", "record", "process"],
  actionItem: ["create", "read", "update", "delete", "assign"],
});

export const memberRole = workspaceAc.newRole({
  ...memberAc.statements,
  meeting: ["create", "read", "update", "record", "process"],
  actionItem: ["create", "read", "update", "assign"],
});

export const viewerRole = workspaceAc.newRole({
  meeting: ["read"],
  actionItem: ["read"],
});

export const workspaceRoles = {
  owner: ownerRole,
  admin: adminRole,
  member: memberRole,
  viewer: viewerRole,
} as const;

export type WorkspaceRoleName = keyof typeof workspaceRoles;

export const ROLE_META: Record<
  WorkspaceRoleName,
  { label: string; description: string }
> = {
  owner: {
    label: "Owner",
    description: "Full control over workspace, billing, roles, and deletions.",
  },
  admin: {
    label: "Admin",
    description: "Manage members, invitations, teams, and all meetings.",
  },
  member: {
    label: "Member",
    description: "Record, upload, review meetings, and update action items.",
  },
  viewer: {
    label: "Viewer",
    description: "Read-only access to transcripts, decisions, and tasks.",
  },
};
