"use client";

import { useQuery } from "convex/react";
import { FileAudio, Mic, Plus, Search, Upload } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { StatusBadge } from "@/components/meetings/status-badge";
import { isConvexConfigured } from "@/components/providers/convex-client-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/convex/_generated/api";
import { authClient } from "@/lib/auth-client";
import type { MeetingStatus } from "@/lib/contracts/meeting";
import { cn, formatDuration, formatRelativeDate } from "@/lib/utils";

const STATUS_FILTERS: { label: string; value: MeetingStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Ready", value: "ready" },
  { label: "Transcribing", value: "transcribing" },
  { label: "Extracting", value: "extracting" },
  { label: "Queued", value: "queued" },
  { label: "Failed", value: "failed" },
];

function MeetingsLive() {
  const { data: activeOrg } = authClient.useActiveOrganization();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<MeetingStatus | "all">(
    "all",
  );

  const meetings = useQuery(
    api.meetings.listMeetings,
    activeOrg?.id
      ? {
          organizationId: activeOrg.id,
          status: statusFilter === "all" ? undefined : statusFilter,
          search: search.trim() || undefined,
        }
      : "skip",
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-primary">
            {activeOrg?.name ?? "Workspace"}
          </p>
          <h1 className="mt-1 font-serif text-3xl font-normal tracking-tight">
            Meetings
          </h1>
        </div>
        <Button asChild>
          <Link href="/meetings/new">
            <Plus className="h-4 w-4" />
            New meeting
          </Link>
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search meeting titles..."
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatusFilter(f.value)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                statusFilter === f.value
                  ? "border-primary bg-primary-surface text-primary"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {!activeOrg ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Select or create a workspace in the sidebar to view meetings.
          </CardContent>
        </Card>
      ) : (meetings ?? []).length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <p className="text-sm font-medium">No matching meetings</p>
            <p className="max-w-sm text-xs text-muted-foreground">
              Start a live browser recording or upload an audio file to turn
              your conversation into a brief.
            </p>
            <div className="flex gap-2">
              <Button asChild size="sm" variant="recording">
                <Link href="/meetings/new?mode=record">
                  <Mic className="h-3.5 w-3.5" />
                  Record live
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/meetings/new?mode=upload">
                  <Upload className="h-3.5 w-3.5" />
                  Upload audio
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {(meetings ?? []).map((m) => (
            <Link key={m._id} href={`/meetings/${m._id}`}>
              <Card className="h-full transition-colors hover:border-primary/45">
                <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={m.status} />
                      <Badge variant="outline">
                        {m.source === "live_recording" ? (
                          <>
                            <Mic className="h-3 w-3 text-accent" />
                            Live
                          </>
                        ) : (
                          <>
                            <FileAudio className="h-3 w-3 text-primary" />
                            Upload
                          </>
                        )}
                      </Badge>
                    </div>
                    <h2 className="mt-3 font-serif text-xl font-normal leading-snug">
                      {m.title}
                    </h2>
                    {m.executiveSummary ? (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {m.executiveSummary}
                      </p>
                    ) : (
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        {m.progressStep ?? m.fileName}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-border/70 pt-3 font-mono text-[11px] text-muted-foreground">
                    <span>
                      {m.speakerCount ? `${m.speakerCount} speakers · ` : ""}
                      {formatDuration(m.durationSeconds)}
                    </span>
                    <span>{formatRelativeDate(m.createdAt)}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function MeetingsPage() {
  if (!isConvexConfigured()) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Connect Convex env vars to view live workspace meetings, or try the{" "}
          <Link href="/demo" className="text-primary underline">
            interactive demo
          </Link>
          .
        </CardContent>
      </Card>
    );
  }
  return <MeetingsLive />;
}
