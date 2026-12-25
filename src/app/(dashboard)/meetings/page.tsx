import Link from "next/link";
import { Clock, Plus, Users } from "lucide-react";
import { DEMO_MEETINGS } from "@/lib/demo-data";
import { formatMs, formatShortDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MeetingStatusBadge } from "@/components/meetings/status-badge";

export default function MeetingsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
            Library
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.025em]">
            Meetings
          </h1>
        </div>
        <Button asChild size="sm">
          <Link href="/meetings/new">
            <Plus className="size-3.5" />
            New recording
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {DEMO_MEETINGS.map((meeting) => (
          <Link key={meeting.id} href="/demo" className="group block">
            <Card className="h-full transition-colors group-hover:border-primary/40">
              <CardContent className="p-5 flex h-full flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <MeetingStatusBadge status={meeting.status} />
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {formatShortDate(meeting.meetingDate)}
                    </span>
                  </div>
                  <h2 className="mt-3 text-base font-semibold tracking-[-0.015em] text-foreground group-hover:text-primary transition-colors">
                    {meeting.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground line-clamp-2">
                    {meeting.summary}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                  <div className="flex items-center gap-3 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3" />
                      {formatMs(meeting.durationMs)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3" />
                      {meeting.speakerCount} speakers
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-foreground tabular-nums">
                    {meeting.decisions.length}D · {meeting.actionItems.length}T
                  </span>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
