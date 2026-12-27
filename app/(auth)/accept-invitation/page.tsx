"use client";

import {
  AudioLines,
  Check,
  Clock,
  Mail,
  ShieldCheck,
  UserPlus,
  X,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { orgClient, signOut, useSession } from "@/lib/auth-client";
import { ROLE_META, type WorkspaceRoleName } from "@/lib/auth-permissions";

interface InvitationDetails {
  id: string;
  email: string;
  role: string;
  organizationId: string;
  organizationName: string;
  organizationSlug?: string;
  inviterEmail?: string;
  expiresAt?: string | number | Date;
}

function formatExpiry(value?: string | number | Date): string {
  if (!value) return "7 days after it was sent";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "7 days after it was sent";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function roleLabel(role: string): string {
  const key = role.trim() as WorkspaceRoleName;
  return key in ROLE_META ? ROLE_META[key].label : role;
}

function InvitationShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <Link href="/" className="mb-8 flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-primary text-primary-foreground">
          <AudioLines className="h-4 w-4" />
        </span>
        <span className="font-serif text-xl font-medium tracking-tight">
          VoiceBrief
        </span>
      </Link>

      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-primary-surface text-primary">
            <Mail className="h-5 w-5" />
          </div>
          <CardTitle className="font-serif text-2xl font-normal">
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>

      <p className="mt-6 text-center font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
        Shared meeting briefs, transcripts &amp; decisions
      </p>
    </div>
  );
}

function AcceptInvitationContent() {
  const searchParams = useSearchParams();
  const invitationId = searchParams.get("id")?.trim() ?? "";
  const { data: session, isPending: sessionPending } = useSession();
  const sessionUserId = session?.user?.id ?? null;

  const [invitation, setInvitation] = useState<InvitationDetails | null>(null);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState<"accept" | "reject" | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [declined, setDeclined] = useState(false);

  const invitePath = `/accept-invitation?id=${encodeURIComponent(invitationId)}`;
  const signInHref = `/sign-in?redirect=${encodeURIComponent(invitePath)}`;
  const signUpHref = `/sign-up?redirect=${encodeURIComponent(invitePath)}`;

  useEffect(() => {
    let cancelled = false;

    async function loadInvitation() {
      if (!invitationId) {
        setChecking(false);
        setError("This invitation link is missing its invitation ID.");
        return;
      }
      if (sessionPending) return;
      if (!sessionUserId) {
        setChecking(false);
        return;
      }

      setChecking(true);
      setError(null);
      try {
        const res = await orgClient.getInvitation({
          query: { id: invitationId },
        });
        if (cancelled) return;
        if (res.error) {
          setInvitation(null);
          setError(
            res.error.message ??
              "This invitation is no longer available. Ask your teammate to resend it.",
          );
          return;
        }
        setInvitation(res.data as unknown as InvitationDetails);
      } catch (err) {
        if (cancelled) return;
        setInvitation(null);
        setError(
          err instanceof Error
            ? err.message
            : "Could not load this invitation. Please try again.",
        );
      } finally {
        if (!cancelled) setChecking(false);
      }
    }

    void loadInvitation();
    return () => {
      cancelled = true;
    };
  }, [invitationId, sessionPending, sessionUserId]);

  async function handleAccept() {
    if (!invitation || action) return;
    setAction("accept");
    setError(null);
    try {
      const res = await orgClient.acceptInvitation({
        invitationId: invitation.id,
      });
      if (res.error) {
        setError(res.error.message ?? "Could not accept this invitation.");
        return;
      }
      // Better Auth's acceptInvitation already makes the joined organization
      // the active organization on this session.
      setAccepted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not accept this invitation. Please try again.",
      );
    } finally {
      setAction(null);
    }
  }

  async function handleDecline() {
    if (!invitation || action) return;
    setAction("reject");
    setError(null);
    try {
      const res = await orgClient.rejectInvitation({
        invitationId: invitation.id,
      });
      if (res.error) {
        setError(res.error.message ?? "Could not decline this invitation.");
        return;
      }
      setDeclined(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not decline this invitation. Please try again.",
      );
    } finally {
      setAction(null);
    }
  }

  async function handleSwitchAccount() {
    await signOut();
    window.location.href = signInHref;
  }

  if (accepted && invitation) {
    return (
      <InvitationShell
        title={`You're in, ${session?.user?.name?.split(" ")[0] || "teammate"}`}
        description={`You now have ${roleLabel(invitation.role)} access to ${invitation.organizationName}.`}
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-md border border-success/30 bg-success-surface px-4 py-3 text-xs leading-relaxed text-success">
            <Check className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              The workspace is now active on your account. Head to your
              dashboard to see shared meetings, transcripts, and action items.
            </span>
          </div>
          <Button asChild className="w-full">
            <Link href="/dashboard">Open workspace</Link>
          </Button>
        </div>
      </InvitationShell>
    );
  }

  if (declined) {
    return (
      <InvitationShell
        title="Invitation declined"
        description="No changes were made to your workspaces."
      >
        <div className="space-y-3">
          <p className="text-center text-xs leading-relaxed text-muted-foreground">
            If this was accidental, ask a workspace admin to send you a new
            invitation.
          </p>
          <Button asChild variant="outline" className="w-full">
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        </div>
      </InvitationShell>
    );
  }

  if (!invitationId) {
    return (
      <InvitationShell
        title="Invitation link incomplete"
        description="The link is missing the invitation identifier."
      >
        <div className="space-y-3">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Open the newest invitation email from VoiceBrief, or ask a workspace
            admin to resend your invitation.
          </p>
          <Button asChild variant="outline" className="w-full">
            <Link href="/">Back to home</Link>
          </Button>
        </div>
      </InvitationShell>
    );
  }

  if (sessionPending || checking) {
    return (
      <InvitationShell
        title="Checking your invitation"
        description="Verifying access with your signed-in account."
      >
        <div className="flex items-center justify-center gap-2 py-4 text-xs text-muted-foreground">
          <Clock className="h-4 w-4 animate-pulse text-primary" />
          Loading invitation details...
        </div>
      </InvitationShell>
    );
  }

  if (!sessionUserId) {
    return (
      <InvitationShell
        title="You're invited to a VoiceBrief workspace"
        description="Sign in or create an account with the email address that received this invitation."
      >
        <div className="space-y-3">
          <Button asChild className="w-full">
            <Link href={signInHref}>Sign in to accept</Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href={signUpHref}>
              <UserPlus className="h-4 w-4" />
              Create an account
            </Link>
          </Button>
          <p className="pt-1 text-center text-[11px] leading-relaxed text-muted-foreground">
            Invitations are matched to the recipient email address. Use the same
            address the invitation was sent to.
          </p>
        </div>
      </InvitationShell>
    );
  }

  if (error || !invitation) {
    return (
      <InvitationShell
        title="Invitation unavailable"
        description={
          error ??
          "This invitation could not be found. It may have expired or already been used."
        }
      >
        <div className="space-y-3">
          <div className="rounded-md border border-border bg-background px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            Signed in as{" "}
            <span className="font-medium text-foreground">
              {session?.user?.email}
            </span>
            . Invitations can only be accepted by the invited email address.
          </div>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => void handleSwitchAccount()}
          >
            Sign out &amp; use another account
          </Button>
          <Button asChild variant="ghost" className="w-full">
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        </div>
      </InvitationShell>
    );
  }

  return (
    <InvitationShell
      title={`Join ${invitation.organizationName}`}
      description={
        invitation.inviterEmail
          ? `${invitation.inviterEmail} invited you to collaborate on VoiceBrief.`
          : "You've been invited to collaborate on VoiceBrief."
      }
    >
      <div className="space-y-4">
        <div className="divide-y divide-border rounded-md border border-border bg-background text-sm">
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="text-xs text-muted-foreground">Workspace</span>
            <span className="text-right font-medium">
              {invitation.organizationName}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="text-xs text-muted-foreground">Role</span>
            <span className="text-right font-medium">
              {roleLabel(invitation.role)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="text-xs text-muted-foreground">Invited email</span>
            <span className="break-all text-right font-medium">
              {invitation.email}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="text-xs text-muted-foreground">Expires</span>
            <span className="text-right font-medium">
              {formatExpiry(invitation.expiresAt)}
            </span>
          </div>
        </div>

        <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
          Accepting adds this workspace to your account and switches to it as
          your active workspace.
        </p>

        {error ? (
          <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        ) : null}

        <div className="grid gap-2 sm:grid-cols-2">
          <Button
            onClick={() => void handleAccept()}
            disabled={action !== null}
          >
            <Check className="h-4 w-4" />
            {action === "accept" ? "Joining..." : "Accept invitation"}
          </Button>
          <Button
            variant="outline"
            onClick={() => void handleDecline()}
            disabled={action !== null}
          >
            <X className="h-4 w-4" />
            {action === "reject" ? "Declining..." : "Decline"}
          </Button>
        </div>

        <p className="text-center text-[11px] text-muted-foreground">
          Signed in as {session?.user?.email}.{" "}
          <button
            type="button"
            className="font-medium text-primary hover:underline"
            onClick={() => void handleSwitchAccount()}
          >
            Use another account
          </button>
        </p>
      </div>
    </InvitationShell>
  );
}

export default function AcceptInvitationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
          Loading invitation...
        </div>
      }
    >
      <AcceptInvitationContent />
    </Suspense>
  );
}
