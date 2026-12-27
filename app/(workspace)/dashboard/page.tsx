"use client";

import { useQuery } from "convex/react";
import {
  ArrowRight,
  AudioLines,
  Building2,
  CheckSquare,
  FileAudio,
  Mic,
  Sparkles,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/meetings/status-badge";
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
import { api } from "@/convex/_generated/api";
import { authClient, useSession } from "@/lib/auth-client";
import { formatDuration, formatRelativeDate } from "@/lib/utils";

function UnconfiguredState() {
  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <Badge variant="amber" className="w-fit">
          Setup needed
        </Badge>
        <CardTitle className="mt-2 font-serif text-2xl font-normal">
          Connect Convex &amp; pipeline keys to unlock live workspaces
        </CardTitle>
        <CardDescription>
          This preview is running without{" "}
          <code className="font-mono text-xs">NEXT_PUBLIC_CONVEX_URL</code> set.
          Configure the environment variables in{" "}
          <code className="font-mono text-xs">.env.example</code> and run{" "}
          <code className="font-mono text-xs">npx convex dev</code> to persist
          meetings, Better Auth organizations, and realtime status updates.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/demo">
            <Sparkles className="h-4 w-4" />
            Explore interactive demo
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/meetings/new">Preview capture studio</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

function DashboardLive() {
  const { data: session, isPending: sessionLoading } = useSession();
  const { data: activeOrg, isPending: orgLoading } =
    authClient.useActiveOrganization();

  const summary = useQuery(
    api.meetings.getDashboardSummary,
    activeOrg?.id ? { organizationId: activeOrg.id } : "skip",
  );

  if (sessionLoading || orgLoading) {
    return (
      <div className="py-16 text-center text-sm text-muted-foreground">
        Loading your workspace...
      </div>
    );
  }

  if (!session) {
    return (
      <Card className="mx-auto max-w-lg">
        <CardHeader>
          <CardTitle className="font-serif text-2xl font-normal">
            Sign in to continue
          </CardTitle>
          <CardDescription>
            Sign in with Better Auth to access your team&apos;s recordings,
            transcripts, and action items.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex gap-3">
          <Button asChild>
            <Link href="/sign-in">Sign in</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/demo">Explore demo</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!activeOrg) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-md bg-primary-surface text-primary">
            <Building2 className="h-5 w-5" />
          </div>
          <CardTitle className="font-serif text-2xl font-normal">
            Create or select a team workspace
          </CardTitle>
          <CardDescription>
            VoiceBrief scopes every meeting, transcript, and task to a Better
            Auth organization. Use the workspace switcher in the sidebar or open
            the Team console to get started.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex gap-3">
          <Button asChild>
            <Link href="/team">Open Team &amp; Workspaces</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/demo">Sample brief</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const stats = summary?.stats ?? {
    totalMeetings: 0,
    readyMeetings: 0,
    processingMeetings: 0,
    totalDecisions: 0,
    openActionItems: 0,
    totalActionItems: 0,
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-primary">
            {activeOrg.name} · {summary?.role ?? "member"}
          </p>
          <h1 className="mt-1 font-serif text-3xl font-normal tracking-tight sm:text-4xl">
            Workspace Overview
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/meetings/new?mode=upload">
              <Upload className="h-4 w-4" />
              Upload audio
            </Link>
          </Button>
          <Button asChild variant="recording">
            <Link href="/meetings/new?mode=record">
              <Mic className="h-4 w-4" />
              Record live
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Total meetings",
            value: stats.totalMeetings,
            sub: `${stats.readyMeetings} ready`,
          },
          {
            label: "Processing now",
            value: stats.processingMeetings,
            sub: "Inngest + AssemblyAI",
          },
          {
            label: "Decisions captured",
            value: stats.totalDecisions,
            sub: "Quote-grounded",
          },
          {
            label: "Open action items",
            value: stats.openActionItems,
            sub: `${stats.totalActionItems} total`,
          },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-muted-foreground">
                {s.label}
              </p>
              <p className="mt-2 font-serif text-3xl font-normal tabular-nums">
                {s.value}
              </p>
              <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                {s.sub}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Meetings */}
        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-3">
            <div>
              <CardTitle className="font-serif text-xl font-normal">
                Recent meetings
              </CardTitle>
              <CardDescription>
                Live processing updates synced via Convex queries.
              </CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/meetings">
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {(summary?.recentMeetings ?? []).length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-primary">
                  <AudioLines className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-medium">No recordings yet</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Record a live meeting or upload an audio file to generate
                    your first team brief.
                  </p>
                </div>
                <Button asChild size="sm">
                  <Link href="/meetings/new">Capture first meeting</Link>
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {(summary?.recentMeetings ?? []).map((meeting) => (
                  <Link
                    key={meeting._id}
                    href={`/meetings/${meeting._id}`}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-secondary/40"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        {meeting.source === "live_recording" ? (
                          <Mic className="h-3.5 w-3.5 shrink-0 text-accent" />
                        ) : (
                          <FileAudio className="h-3.5 w-3.5 shrink-0 text-primary" />
                        )}
                        <p className="truncate text-sm font-medium">
                          {meeting.title}
                        </p>
                      </div>
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {meeting.progressStep ?? meeting.fileName} ·{" "}
                        {formatDuration(meeting.durationSeconds)} ·{" "}
                        {formatRelativeDate(meeting.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={meeting.status} />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Activity Feed */}
        <Card className="lg:col-span-4">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="font-serif text-xl font-normal">
              Team activity
            </CardTitle>
            <CardDescription>Recent workspace events.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            {(summary?.recentActivity ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Activity will appear as your team uploads, records, and
                completes action items.
              </p>
            ) : (
              (summary?.recentActivity ?? []).map((entry) => (
                <div
                  key={entry._id}
                  className="flex items-start gap-2.5 text-xs"
                >
                  <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <p className="text-foreground">
                      <span className="font-medium">{entry.actorName}</span>{" "}
                      <span className="text-muted-foreground">
                        {entry.event.replace(".", " ")}
                      </span>
                    </p>
                    {entry.detail ? (
                      <p className="truncate text-muted-foreground">
                        {entry.detail}
                      </p>
                    ) : null}
                    <p className="font-mono text-[10px] text-muted-foreground/80">
                      {formatRelativeDate(entry.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  if (!isConvexConfigured()) return <UnconfiguredState />;
  return <DashboardLive />;
}
