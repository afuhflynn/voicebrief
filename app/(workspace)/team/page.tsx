"use client";

import { useQuery } from "convex/react";
import {
  Building2,
  KeyRound,
  Mail,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { isConvexConfigured } from "@/components/providers/convex-client-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/convex/_generated/api";
import {
  authClient,
  orgClient,
  twoFactorAuthClient,
  useSession,
} from "@/lib/auth-client";
import { ROLE_META, type WorkspaceRoleName } from "@/lib/auth-permissions";
import { formatRelativeDate, slugify } from "@/lib/utils";

interface SessionItem {
  id: string;
  token: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  createdAt: Date | string;
}

interface InvitationItem {
  id: string;
  email: string;
  role: string;
  status: string;
  teamId?: string | null;
}

interface TeamItem {
  id: string;
  name: string;
}

function TeamConsoleLive() {
  const { data: session } = useSession();
  const { data: activeOrg, refetch: refetchActive } =
    authClient.useActiveOrganization();
  const { refetch: refetchOrgs } = authClient.useListOrganizations();
  const emailConfig = useQuery(api.emails.getEmailConfiguration);
  const emailConfigured = emailConfig?.configured === true;

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Create org state
  const [newOrgName, setNewOrgName] = useState("");
  // Invite state
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<WorkspaceRoleName>("member");
  const [inviteTeamId, setInviteTeamId] = useState("");
  // Team state
  const [newTeamName, setNewTeamName] = useState("");
  const [teams, setTeams] = useState<TeamItem[]>([]);
  const [invitations, setInvitations] = useState<InvitationItem[]>([]);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  // 2FA state
  const [twoFactorPassword, setTwoFactorPassword] = useState("");
  const [totpUri, setTotpUri] = useState<string | null>(null);

  const loadWorkspaceLists = useCallback(async () => {
    try {
      const sRes = await authClient.listSessions();
      if (sRes.data) {
        setSessions(sRes.data as SessionItem[]);
      }
      if (activeOrg?.id) {
        const [tRes, iRes] = await Promise.all([
          orgClient.listTeams({ query: { organizationId: activeOrg.id } }),
          orgClient.listInvitations({
            query: { organizationId: activeOrg.id },
          }),
        ]);
        setTeams((tRes.data as TeamItem[]) ?? []);
        setInvitations((iRes.data as InvitationItem[]) ?? []);
      }
    } catch {
      // Keep UI quiet when session isn't ready yet.
    }
  }, [activeOrg?.id]);

  useEffect(() => {
    void loadWorkspaceLists();
  }, [loadWorkspaceLists]);

  function flash(msg: string) {
    setError(null);
    setNotice(msg);
  }

  async function handleCreateOrg(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const name = newOrgName.trim();
    if (name.length < 2) return;
    const res = await orgClient.create({
      name,
      slug: `${slugify(name)}-${Math.random().toString(36).slice(2, 6)}`,
    });
    if (res.error) {
      setError(res.error.message ?? "Could not create workspace.");
      return;
    }
    if (res.data?.id) {
      await orgClient.setActive({ organizationId: res.data.id });
    }
    setNewOrgName("");
    await Promise.all([refetchOrgs(), refetchActive(), loadWorkspaceLists()]);
    flash(`Workspace "${name}" created and set active.`);
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!activeOrg?.id) return;
    setError(null);
    const res = await orgClient.inviteMember({
      organizationId: activeOrg.id,
      email: inviteEmail.trim(),
      role: inviteRole,
      ...(inviteTeamId ? { teamId: inviteTeamId } : {}),
    });
    if (res.error) {
      setError(res.error.message ?? "Invitation failed.");
      return;
    }
    setInviteEmail("");
    await loadWorkspaceLists();
    flash(`Invitation sent with role "${inviteRole}".`);
  }

  async function handleCreateTeam(e: React.FormEvent) {
    e.preventDefault();
    if (!activeOrg?.id || !newTeamName.trim()) return;
    setError(null);
    const res = await orgClient.createTeam({
      organizationId: activeOrg.id,
      name: newTeamName.trim(),
    });
    if (res.error) {
      setError(res.error.message ?? "Could not create sub-team.");
      return;
    }
    setNewTeamName("");
    await loadWorkspaceLists();
    flash("Sub-team created.");
  }

  async function handleChangeRole(memberId: string, role: WorkspaceRoleName) {
    if (!activeOrg?.id) return;
    const res = await orgClient.updateMemberRole({
      organizationId: activeOrg.id,
      memberId,
      role,
    });
    if (res.error) {
      setError(res.error.message ?? "Role update failed.");
      return;
    }
    await refetchActive();
    flash(`Updated member role to ${role}.`);
  }

  async function handleRemoveMember(memberIdOrEmail: string) {
    if (!activeOrg?.id) return;
    const res = await orgClient.removeMember({
      organizationId: activeOrg.id,
      memberIdOrEmail,
    });
    if (res.error) {
      setError(res.error.message ?? "Could not remove member.");
      return;
    }
    await refetchActive();
    flash("Member removed.");
  }

  async function handleCancelInvite(invitationId: string) {
    const res = await orgClient.cancelInvitation({ invitationId });
    if (res.error) {
      setError(res.error.message ?? "Could not cancel invitation.");
      return;
    }
    await loadWorkspaceLists();
    flash("Invitation cancelled.");
  }

  async function handleRevokeSession(token: string) {
    const res = await authClient.revokeSession({ token });
    if (res.error) {
      setError(res.error.message ?? "Could not revoke session.");
      return;
    }
    await loadWorkspaceLists();
    flash("Session revoked.");
  }

  async function handleEnableTwoFactor(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await twoFactorAuthClient.enable({
      password: twoFactorPassword,
    });
    if (res.error) {
      setError(res.error.message ?? "Could not enable 2FA.");
      return;
    }
    const uri =
      res.data && "totpURI" in res.data && typeof res.data.totpURI === "string"
        ? res.data.totpURI
        : null;
    setTotpUri(uri);
    setTwoFactorPassword("");
    flash(
      "Two-factor secret generated. Add the URI to your authenticator app.",
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-widest text-primary">
          Better Auth · Organizations, Teams &amp; 2FA
        </p>
        <h1 className="mt-1 font-serif text-3xl font-normal tracking-tight">
          Team &amp; Security
        </h1>
      </div>

      {notice ? (
        <p className="rounded-md border border-success/30 bg-success-surface px-4 py-2.5 text-xs text-success">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs text-destructive">
          {error}
        </p>
      ) : null}

      <Tabs defaultValue="members">
        <TabsList>
          <TabsTrigger value="members">
            <Users className="h-3.5 w-3.5" />
            Members &amp; Roles
          </TabsTrigger>
          <TabsTrigger value="invites">
            <Mail className="h-3.5 w-3.5" />
            Invitations ({invitations.length})
          </TabsTrigger>
          <TabsTrigger value="teams">
            <Building2 className="h-3.5 w-3.5" />
            Sub-teams ({teams.length})
          </TabsTrigger>
          <TabsTrigger value="security">
            <ShieldCheck className="h-3.5 w-3.5" />
            Security &amp; Sessions
          </TabsTrigger>
        </TabsList>

        {/* Members & RBAC */}
        <TabsContent value="members" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-xl font-normal">
                Active workspace members
              </CardTitle>
              <CardDescription>
                {activeOrg
                  ? `Managing "${activeOrg.name}" (${activeOrg.slug}).`
                  : "Create your first workspace below to invite teammates."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {!activeOrg ? (
                <form
                  onSubmit={handleCreateOrg}
                  className="flex flex-col gap-2 sm:flex-row"
                >
                  <Input
                    value={newOrgName}
                    onChange={(e) => setNewOrgName(e.target.value)}
                    placeholder="Workspace name (e.g. Editorial Studio)"
                    required
                  />
                  <Button type="submit">
                    <Plus className="h-4 w-4" />
                    Create workspace
                  </Button>
                </form>
              ) : (
                (activeOrg.members ?? []).map((member) => (
                  <div
                    key={member.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-background px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium">
                        {member.user?.name ?? member.userId}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {member.user?.email}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={member.role}
                        onChange={(e) =>
                          void handleChangeRole(
                            member.id,
                            e.target.value as WorkspaceRoleName,
                          )
                        }
                        className="h-8 rounded-md border border-input bg-card px-2 text-xs capitalize"
                      >
                        <option value="owner">Owner</option>
                        <option value="admin">Admin</option>
                        <option value="member">Member</option>
                        <option value="viewer">Viewer</option>
                      </select>
                      {member.userId !== session?.user?.id ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => void handleRemoveMember(member.id)}
                          aria-label="Remove member"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Role capability matrix */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(Object.keys(ROLE_META) as WorkspaceRoleName[]).map((role) => (
              <Card key={role}>
                <CardContent className="p-4">
                  <Badge variant="outline" className="capitalize">
                    {ROLE_META[role].label}
                  </Badge>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {ROLE_META[role].description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Invitations */}
        <TabsContent value="invites" className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-xl font-normal">
                Invite a teammate
              </CardTitle>
              <CardDescription>
                Assign a Better Auth role and optional sub-team, then send a
                secure invitation link by email through Resend.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {emailConfig && !emailConfigured ? (
                <div className="rounded-md border border-accent/40 bg-accent/10 px-4 py-3 text-xs leading-relaxed">
                  <p className="font-medium text-foreground">
                    Email delivery is not configured yet
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    Set{" "}
                    {!emailConfig.hasApiKey
                      ? "RESEND_API_KEY"
                      : "RESEND_FROM_EMAIL"}
                    {!emailConfig.hasApiKey && !emailConfig.hasFromAddress
                      ? " and RESEND_FROM_EMAIL"
                      : ""}{" "}
                    in the Convex environment, then deploy functions before
                    inviting teammates. In the meantime, existing invitations
                    can still be reviewed or cancelled below.
                  </p>
                </div>
              ) : null}
              <form
                onSubmit={handleInvite}
                className="grid gap-3 sm:grid-cols-12"
              >
                <div className="space-y-1 sm:col-span-5">
                  <Label htmlFor="inv-email">Email</Label>
                  <Input
                    id="inv-email"
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="teammate@company.com"
                    required
                  />
                </div>
                <div className="space-y-1 sm:col-span-3">
                  <Label htmlFor="inv-role">Role</Label>
                  <select
                    id="inv-role"
                    value={inviteRole}
                    onChange={(e) =>
                      setInviteRole(e.target.value as WorkspaceRoleName)
                    }
                    className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm"
                  >
                    <option value="admin">Admin</option>
                    <option value="member">Member</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="inv-team">Sub-team</Label>
                  <select
                    id="inv-team"
                    value={inviteTeamId}
                    onChange={(e) => setInviteTeamId(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm"
                  >
                    <option value="">All</option>
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end sm:col-span-2">
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={!activeOrg || !emailConfigured}
                  >
                    Send invite
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-xl font-normal">
                Pending &amp; past invitations
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {invitations.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No invitations yet.
                </p>
              ) : (
                invitations.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-background px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-medium text-foreground">{inv.email}</p>
                      <p className="capitalize text-muted-foreground">
                        {inv.role} · {inv.status}
                      </p>
                    </div>
                    {inv.status === "pending" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void handleCancelInvite(inv.id)}
                      >
                        Cancel
                      </Button>
                    ) : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sub-teams */}
        <TabsContent value="teams" className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-xl font-normal">
                Workspace sub-teams
              </CardTitle>
              <CardDescription>
                Group departments or client squads inside your organization
                using Better Auth&apos;s Teams extension.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={handleCreateTeam}
                className="flex flex-col gap-2 sm:flex-row"
              >
                <Input
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  placeholder="Sub-team name (e.g. Design Systems)"
                  required
                />
                <Button type="submit" disabled={!activeOrg}>
                  <Plus className="h-4 w-4" />
                  Create sub-team
                </Button>
              </form>

              <div className="space-y-2">
                {teams.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No sub-teams created yet.
                  </p>
                ) : (
                  teams.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between rounded-md border border-border bg-background px-4 py-3 text-sm"
                    >
                      <span className="font-medium">{t.name}</span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          await orgClient.setActiveTeam({ teamId: t.id });
                          flash(`Active sub-team switched to "${t.name}".`);
                        }}
                      >
                        Set active
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security & Sessions */}
        <TabsContent value="security" className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-serif text-xl font-normal">
                <KeyRound className="h-4 w-4 text-primary" />
                Two-Factor Authentication (TOTP)
              </CardTitle>
              <CardDescription>
                Protect your account and organization roles with authenticator
                app verification.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {session?.user?.twoFactorEnabled ? (
                <Badge variant="success">2FA enabled on this account</Badge>
              ) : (
                <form
                  onSubmit={handleEnableTwoFactor}
                  className="flex flex-col gap-2 sm:flex-row sm:items-end"
                >
                  <div className="flex-1 space-y-1">
                    <Label htmlFor="2fa-password">
                      Confirm password to enable 2FA
                    </Label>
                    <Input
                      id="2fa-password"
                      type="password"
                      value={twoFactorPassword}
                      onChange={(e) => setTwoFactorPassword(e.target.value)}
                      placeholder="Current password"
                      required
                    />
                  </div>
                  <Button type="submit">Enable 2FA</Button>
                </form>
              )}

              {totpUri ? (
                <div className="rounded-md border border-border bg-background p-3">
                  <p className="text-xs font-medium">Authenticator URI</p>
                  <p className="mt-1 break-all font-mono text-[11px] text-muted-foreground">
                    {totpUri}
                  </p>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-xl font-normal">
                Active sessions
              </CardTitle>
              <CardDescription>
                Review signed-in browsers and revoke stale sessions instantly.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {sessions.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No additional active sessions found.
                </p>
              ) : (
                sessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-background px-4 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {s.userAgent || "Browser session"}
                      </p>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {s.ipAddress || "unknown IP"} ·{" "}
                        {formatRelativeDate(new Date(s.createdAt).getTime())}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void handleRevokeSession(s.token)}
                    >
                      Revoke
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function TeamPage() {
  if (!isConvexConfigured()) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Connect Convex env vars to manage Better Auth organizations,
          sub-teams, invitations, 2FA, and sessions. View the{" "}
          <Link href="/demo" className="text-primary underline">
            demo workspace
          </Link>{" "}
          in the meantime.
        </CardContent>
      </Card>
    );
  }
  return <TeamConsoleLive />;
}
