import Link from "next/link";
import {
  ArrowRight,
  AudioLines,
  CheckCircle2,
  Clock,
  Plus,
  AlertCircle,
} from "lucide-react";
import { ALL_DEMO_ACTION_ITEMS, DEMO_MEETINGS } from "@/lib/demo-data";
import { formatMs, formatShortDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  MeetingStatusBadge,
  TaskStatusBadge,
} from "@/components/meetings/status-badge";
import { isConvexConfigured } from "@/lib/env";

export default function DashboardPage() {
  const configured = isConvexConfigured();
  const suggestedTasks = ALL_DEMO_ACTION_ITEMS.filter(
    (item) => item.status === "suggested",
  );
  const openTasks = ALL_DEMO_ACTION_ITEMS.filter(
    (item) => item.status === "approved" || item.status === "in_progress",
  );
  const completedTasks = ALL_DEMO_ACTION_ITEMS.filter(
    (item) => item.status === "completed",
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
            Workspace Overview
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.025em]">
            Decisions &amp; follow-through
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/demo">Open demo meeting</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/meetings/new">
              <Plus className="size-3.5" />
              New recording
            </Link>
          </Button>
        </div>
      </div>

      {!configured && (
        <div className="flex flex-col gap-2 rounded-lg border border-warning/30 bg-warning-surface px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-warning-foreground dark:text-warning" />
            <div>
              <p className="font-medium text-foreground">
                Showing sample workspace data (Convex env not configured yet)
              </p>
              <p className="text-muted-foreground">
                Run <code className="font-mono text-[11px]">pnpm convex:dev</code> and copy values into <code className="font-mono text-[11px]">.env.local</code> to connect live meetings and Better Auth.
              </p>
            </div>
          </div>
          <Button asChild size="xs" variant="outline" className="shrink-0 w-fit">
            <Link href="/demo">Explore demo</Link>
          </Button>
        </div>
      )}

      {/* Metrics row — restrained flat cards with tabular-nums */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Meetings processed",
            value: DEMO_MEETINGS.length,
            sub: `${DEMO_MEETINGS.filter((m) => m.status === "ready").length} ready`,
            icon: AudioLines,
          },
          {
            label: "Awaiting approval",
            value: suggestedTasks.length,
            sub: "AI-suggested tasks",
            icon: Clock,
          },
          {
            label: "Active commitments",
            value: openTasks.length,
            sub: "Approved or in progress",
            icon: CheckCircle2,
          },
          {
            label: "Completed",
            value: completedTasks.length,
            sub: "Verified follow-through",
            icon: CheckCircle2,
          },
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <Card key={metric.label}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    {metric.label}
                  </span>
                  <Icon className="size-3.5 text-muted-foreground" />
                </div>
                <p className="mt-2 font-mono text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                  {metric.value}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {metric.sub}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent meetings */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle>Recent meetings</CardTitle>
            <Link
              href="/meetings"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              View all <ArrowRight className="size-3" />
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {DEMO_MEETINGS.map((meeting) => (
              <Link
                key={meeting.id}
                href="/demo"
                className="flex flex-col gap-2 px-5 py-4 transition-colors hover:bg-secondary/45 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-medium text-foreground">
                      {meeting.title}
                    </p>
                    <MeetingStatusBadge status={meeting.status} />
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                    {meeting.summary}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3 font-mono text-[11px] tabular-nums text-muted-foreground">
                  <span>{formatMs(meeting.durationMs)}</span>
                  <span>{formatShortDate(meeting.meetingDate)}</span>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        {/* Review queue */}
        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle>Human approval queue</CardTitle>
            <Badge variant="warning">{suggestedTasks.length} pending</Badge>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {ALL_DEMO_ACTION_ITEMS.slice(0, 4).map((item) => (
              <div key={item.id} className="px-5 py-3.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[13px] font-medium text-foreground leading-snug">
                    {item.title}
                  </p>
                  <TaskStatusBadge status={item.status} />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>
                    Owner:{" "}
                    {item.assigneeName ?? <em className="italic">Unassigned</em>}
                  </span>
                  <span className="font-mono text-primary">
                    {item.evidenceUtteranceIds[0]}
                  </span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
