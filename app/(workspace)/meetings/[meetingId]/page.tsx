"use client";

import { useMutation, useQuery } from "convex/react";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Download,
  FileAudio,
  Mic,
  Plus,
  Quote,
  RefreshCw,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { StatusBadge } from "@/components/meetings/status-badge";
import { isConvexConfigured } from "@/components/providers/convex-client-provider";
import { TranscriptViewer } from "@/components/transcript/transcript-viewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import {
  roleCanEditMeetings,
  roleCanManageTeam,
} from "@/lib/contracts/meeting";
import {
  cn,
  formatDuration,
  formatFileSize,
  formatTimestampMs,
} from "@/lib/utils";

const PIPELINE_STEPS = [
  { key: "queued", label: "Queued" },
  { key: "transcribing", label: "AssemblyAI" },
  { key: "extracting", label: "Mastra" },
  { key: "ready", label: "Ready" },
] as const;

function MeetingDetailLive() {
  const params = useParams<{ meetingId: string }>();
  const router = useRouter();
  const meetingId = params.meetingId as Id<"meetings">;

  const detail = useQuery(api.meetings.getMeetingDetail, { meetingId });
  const audioUrl = useQuery(api.meetings.getAudioPlaybackUrl, { meetingId });
  const requeueMeeting = useMutation(api.meetings.requeueMeeting);
  const deleteMeeting = useMutation(api.meetings.deleteMeeting);
  const createActionItem = useMutation(api.actionItems.createActionItem);
  const updateActionItem = useMutation(api.actionItems.updateActionItem);
  const deleteActionItem = useMutation(api.actionItems.deleteActionItem);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeTab, setActiveTab] = useState("brief");
  const [highlightedMs, setHighlightedMs] = useState<number | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskOwner, setNewTaskOwner] = useState("");

  if (detail === undefined) {
    return (
      <div className="py-16 text-center text-sm text-muted-foreground">
        Loading meeting workspace...
      </div>
    );
  }

  if (detail === null) {
    return (
      <Card className="mx-auto max-w-lg">
        <CardHeader>
          <CardTitle className="font-serif text-2xl font-normal">
            Meeting not found
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <Link href="/meetings">Back to meetings</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const { meeting, utterances, decisions, actionItems, role } = detail;
  const canEdit = roleCanEditMeetings(role);
  const canDelete = roleCanManageTeam(role);

  function jumpToMs(ms: number) {
    setHighlightedMs(ms);
    setActiveTab("transcript");
    if (audioRef.current) {
      audioRef.current.currentTime = Math.max(0, ms / 1000);
      void audioRef.current.play().catch(() => {});
    }
  }

  async function handleRequeue() {
    const res = await requeueMeeting({ meetingId: meeting._id });
    await fetch("/api/meetings/dispatch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        meetingId: res.meetingId,
        organizationId: res.organizationId,
        reason: "requeue",
      }),
    }).catch(() => {});
  }

  async function handleDelete() {
    if (!window.confirm(`Delete "${meeting.title}" and all extracted items?`)) {
      return;
    }
    await deleteMeeting({ meetingId: meeting._id });
    router.push("/meetings");
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    await createActionItem({
      meetingId: meeting._id,
      title: newTaskTitle.trim(),
      ownerName: newTaskOwner.trim() || undefined,
    });
    setNewTaskTitle("");
    setNewTaskOwner("");
  }

  function handleExportMarkdown() {
    const lines = [
      `# ${meeting.title}`,
      "",
      meeting.executiveSummary ?? "",
      "",
      "## Decisions",
      ...decisions.map(
        (d) => `- **${d.summary}**${d.rationale ? ` — ${d.rationale}` : ""}`,
      ),
      "",
      "## Action Items",
      ...actionItems.map(
        (a) =>
          `- [${a.status === "done" ? "x" : " "}] ${a.title}${a.ownerName ? ` (${a.ownerName})` : ""}`,
      ),
      "",
      "## Transcript",
      ...utterances.map(
        (u) => `**[${formatTimestampMs(u.startMs)}] ${u.speaker}:** ${u.text}`,
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${meeting.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const stepIndex = PIPELINE_STEPS.findIndex((s) => s.key === meeting.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Link
            href="/meetings"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All meetings
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={meeting.status} />
            <Badge variant="outline">
              {meeting.source === "live_recording" ? (
                <>
                  <Mic className="h-3 w-3 text-accent" />
                  Live recording
                </>
              ) : (
                <>
                  <FileAudio className="h-3 w-3 text-primary" />
                  Upload
                </>
              )}
            </Badge>
            <Badge variant="secondary" className="capitalize">
              {role} access
            </Badge>
          </div>
          <h1 className="font-serif text-3xl font-normal tracking-tight sm:text-4xl">
            {meeting.title}
          </h1>
          <p className="font-mono text-xs text-muted-foreground">
            {meeting.fileName} · {formatFileSize(meeting.fileSizeBytes)} ·{" "}
            {formatDuration(meeting.durationSeconds)}
            {meeting.speakerCount ? ` · ${meeting.speakerCount} speakers` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportMarkdown}>
            <Download className="h-3.5 w-3.5" />
            Export MD
          </Button>
          {canEdit ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleRequeue()}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reprocess
            </Button>
          ) : null}
          {canDelete ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleDelete()}
              className="text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          ) : null}
        </div>
      </div>

      {/* Processing stepper */}
      {meeting.status !== "ready" ? (
        <Card>
          <CardContent className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">
                {meeting.progressStep ?? "Processing meeting audio..."}
              </p>
              {meeting.errorMessage ? (
                <Badge variant="destructive">Error</Badge>
              ) : null}
            </div>
            {meeting.errorMessage ? (
              <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {meeting.errorMessage}
              </p>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {PIPELINE_STEPS.map((s, idx) => (
                  <div
                    key={s.key}
                    className={cn(
                      "rounded-md border px-3 py-2 text-center font-mono text-[11px]",
                      idx <= stepIndex
                        ? "border-primary/40 bg-primary-surface text-primary"
                        : "border-border bg-background text-muted-foreground",
                    )}
                  >
                    {s.label}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* Audio player */}
      {audioUrl ? (
        <Card>
          <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center">
            <span className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              Recording
            </span>
            {/* biome-ignore lint/a11y/useMediaCaption: diarized transcript is displayed below */}
            <audio
              ref={audioRef}
              controls
              src={audioUrl}
              className="h-9 w-full"
            />
          </CardContent>
        </Card>
      ) : null}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="brief">
            Brief &amp; Decisions ({decisions.length})
          </TabsTrigger>
          <TabsTrigger value="transcript">
            Transcript ({utterances.length})
          </TabsTrigger>
          <TabsTrigger value="actions">
            Action Items ({actionItems.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="brief" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="font-mono text-[11px] font-semibold uppercase tracking-widest text-primary">
                Executive Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-foreground/92">
                {meeting.executiveSummary ??
                  "The summary will populate automatically once Mastra finishes analyzing the transcript."}
              </p>
            </CardContent>
          </Card>

          {decisions.length > 0 ? (
            <div className="space-y-3">
              <h2 className="font-serif text-2xl font-normal">Decisions</h2>
              {decisions.map((d) => (
                <Card key={d._id}>
                  <CardContent className="space-y-2 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold">{d.summary}</p>
                      {d.timestampMs !== undefined ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (d.timestampMs !== undefined) {
                              jumpToMs(d.timestampMs);
                            }
                          }}
                          className="rounded-sm bg-primary-surface px-2 py-0.5 font-mono text-[11px] font-medium text-primary hover:underline"
                        >
                          {formatTimestampMs(d.timestampMs)}
                          {d.speakerLabel ? ` · ${d.speakerLabel}` : ""}
                        </button>
                      ) : null}
                    </div>
                    {d.rationale ? (
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {d.rationale}
                      </p>
                    ) : null}
                    {d.sourceQuote ? (
                      <div className="flex items-start gap-2 rounded-md border-l-2 border-accent bg-background px-3 py-2 text-xs italic text-muted-foreground">
                        <Quote className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
                        &ldquo;{d.sourceQuote}&rdquo;
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : null}

          {(meeting.keyTakeaways ?? []).length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="font-serif text-xl font-normal">
                  Key takeaways
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {(meeting.keyTakeaways ?? []).map((item) => (
                  <div key={item} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{item}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>

        <TabsContent value="transcript">
          <TranscriptViewer
            utterances={utterances.map((u) => ({
              id: u._id,
              speaker: u.speaker,
              text: u.text,
              startMs: u.startMs,
              endMs: u.endMs,
            }))}
            highlightedMs={highlightedMs}
            onJumpToMs={jumpToMs}
          />
        </TabsContent>

        <TabsContent value="actions" className="space-y-4">
          {canEdit ? (
            <form
              onSubmit={handleAddTask}
              className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3 sm:flex-row"
            >
              <Input
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Add an action item..."
                className="flex-1"
              />
              <Input
                value={newTaskOwner}
                onChange={(e) => setNewTaskOwner(e.target.value)}
                placeholder="Owner (optional)"
                className="sm:w-44"
              />
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </form>
          ) : null}

          {actionItems.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No action items yet.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2.5">
              {actionItems.map((item) => (
                <Card key={item._id}>
                  <CardContent className="flex items-start justify-between gap-3 p-4">
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() =>
                          void updateActionItem({
                            actionItemId: item._id,
                            status: item.status === "done" ? "open" : "done",
                          })
                        }
                        className="mt-0.5 text-muted-foreground hover:text-primary disabled:opacity-50"
                        aria-label="Toggle completion"
                      >
                        {item.status === "done" ? (
                          <CheckCircle2 className="h-5 w-5 text-success" />
                        ) : (
                          <Circle className="h-5 w-5" />
                        )}
                      </button>
                      <div>
                        <p
                          className={cn(
                            "text-sm font-medium",
                            item.status === "done" &&
                              "text-muted-foreground line-through",
                          )}
                        >
                          {item.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          {item.ownerName ? (
                            <span>{item.ownerName}</span>
                          ) : null}
                          {item.dueDateLabel ? (
                            <>
                              <span>·</span>
                              <span>Due {item.dueDateLabel}</span>
                            </>
                          ) : null}
                          {item.timestampMs !== undefined ? (
                            <button
                              type="button"
                              onClick={() => {
                                if (item.timestampMs !== undefined) {
                                  jumpToMs(item.timestampMs);
                                }
                              }}
                              className="font-mono text-[11px] text-primary hover:underline"
                            >
                              {formatTimestampMs(item.timestampMs)}
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          item.priority === "high"
                            ? "destructive"
                            : item.priority === "medium"
                              ? "amber"
                              : "secondary"
                        }
                        className="capitalize"
                      >
                        {item.priority}
                      </Badge>
                      {canEdit ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            void deleteActionItem({ actionItemId: item._id })
                          }
                          aria-label="Delete action item"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function MeetingDetailPage() {
  if (!isConvexConfigured()) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Connect Convex env vars to load live meetings, or explore the{" "}
          <Link href="/demo" className="text-primary underline">
            sample brief
          </Link>
          .
        </CardContent>
      </Card>
    );
  }
  return <MeetingDetailLive />;
}
