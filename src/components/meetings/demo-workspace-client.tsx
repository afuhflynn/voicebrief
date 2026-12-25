"use client";

import * as React from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Clock,
  GitBranch,
  Link2,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { DEMO_MEETINGS, type DemoActionItem } from "@/lib/demo-data";
import type { ActionItemStatus, DecisionStatus } from "@/lib/contracts/meeting";
import { formatMs, formatShortDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AudioWaveformBar } from "@/components/meetings/audio-waveform-bar";
import { MeetingStatusBadge } from "@/components/meetings/status-badge";
import { TranscriptViewer } from "@/components/transcript/transcript-viewer";
import { ActionItemsTable } from "@/components/tasks/action-items-table";

export function DemoWorkspaceClient() {
  const [selectedMeetingId, setSelectedMeetingId] = React.useState(
    DEMO_MEETINGS[0]!.id,
  );
  const meeting = React.useMemo(
    () => DEMO_MEETINGS.find((m) => m.id === selectedMeetingId) ?? DEMO_MEETINGS[0]!,
    [selectedMeetingId],
  );

  const [currentTimeMs, setCurrentTimeMs] = React.useState(52900);
  const [highlightedIds, setHighlightedIds] = React.useState<string[]>([
    "utt_005",
  ]);
  const [activeTab, setActiveTab] = React.useState<string>("insights");

  const [decisionStatuses, setDecisionStatuses] = React.useState<
    Record<string, DecisionStatus>
  >({});
  const [actionItemsByMeeting, setActionItemsByMeeting] = React.useState<
    Record<string, DemoActionItem[]>
  >(() =>
    Object.fromEntries(DEMO_MEETINGS.map((m) => [m.id, m.actionItems])),
  );

  const items = actionItemsByMeeting[meeting.id] ?? meeting.actionItems;

  const jumpToEvidence = React.useCallback(
    (utteranceIds: string[]) => {
      setHighlightedIds(utteranceIds);
      const first = meeting.utterances.find(
        (u) => u.externalId === utteranceIds[0],
      );
      if (first) {
        setCurrentTimeMs(first.startMs);
      }
      toast.info(`Jumped to evidence ${utteranceIds.join(", ")}`);
    },
    [meeting.utterances],
  );

  const handleTaskStatus = React.useCallback(
    (id: string, status: ActionItemStatus) => {
      setActionItemsByMeeting((prev) => ({
        ...prev,
        [meeting.id]: (prev[meeting.id] ?? []).map((item) =>
          item.id === id ? { ...item, status } : item,
        ),
      }));
      const labels: Record<ActionItemStatus, string> = {
        suggested: "Moved back to Needs approval",
        approved: "Action item approved",
        in_progress: "Marked in progress",
        completed: "Action item completed",
        rejected: "Action item rejected",
      };
      toast.success(labels[status]);
    },
    [meeting.id],
  );

  const markers = React.useMemo(
    () =>
      meeting.decisions.flatMap((d) => {
        const firstId = d.evidenceUtteranceIds[0];
        const utt = meeting.utterances.find((u) => u.externalId === firstId);
        return utt ? [{ id: d.id, startMs: utt.startMs, label: d.title }] : [];
      }),
    [meeting],
  );

  const suggestedCount = items.filter((i) => i.status === "suggested").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="font-mono text-[10px]">
              Interactive Demo Workspace
            </Badge>
            <MeetingStatusBadge status={meeting.status} />
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {formatShortDate(meeting.meetingDate)}
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-foreground">
            {meeting.title}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="size-3.5" />
              {formatMs(meeting.durationMs)}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Users className="size-3.5" />
              {meeting.speakerCount} speakers
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <CheckCircle2 className="size-3.5 text-success" />
              {meeting.decisions.length} decisions · {items.length} action items
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {DEMO_MEETINGS.map((m) => (
            <Button
              key={m.id}
              type="button"
              size="sm"
              variant={m.id === meeting.id ? "default" : "outline"}
              onClick={() => {
                setSelectedMeetingId(m.id);
                setHighlightedIds(m.utterances[0] ? [m.utterances[0].externalId] : []);
                setCurrentTimeMs(m.utterances[0]?.startMs ?? 0);
              }}
            >
              {m.id === "mtg_workshop_q1" ? "Workshop sample" : "Arch review"}
            </Button>
          ))}
        </div>
      </div>

      {/* Waveform scrubber */}
      <AudioWaveformBar
        durationMs={meeting.durationMs}
        currentTimeMs={currentTimeMs}
        onSeek={(ms) => {
          setCurrentTimeMs(ms);
          const match = meeting.utterances.find(
            (u) => ms >= u.startMs && ms <= u.endMs,
          );
          if (match) setHighlightedIds([match.externalId]);
        }}
        markers={markers}
        filename={meeting.audioFilename}
      />

      {/* Split intelligence workspace */}
      <div className="grid gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7 space-y-4">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <div className="flex items-center justify-between gap-3">
              <TabsList>
                <TabsTrigger value="insights">
                  <Sparkles className="size-3.5" />
                  Insights &amp; Decisions
                </TabsTrigger>
                <TabsTrigger value="tasks">
                  Action Items
                  {suggestedCount > 0 && (
                    <span className="ml-0.5 rounded bg-warning-surface px-1.5 py-0.2 font-mono text-[10px] text-warning-foreground dark:text-warning">
                      {suggestedCount}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="pipeline">
                  <GitBranch className="size-3.5" />
                  Run trace
                </TabsTrigger>
              </TabsList>
              <Link
                href="/meetings/new"
                className="text-xs font-medium text-primary hover:underline hidden sm:inline"
              >
                Upload your own audio →
              </Link>
            </div>

            <TabsContent value="insights" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Executive summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-[13px] leading-relaxed text-foreground/90">
                    {meeting.summary}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex-row items-center justify-between space-y-0">
                  <CardTitle>Key decisions ({meeting.decisions.length})</CardTitle>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    Click citation to highlight source
                  </span>
                </CardHeader>
                <CardContent className="space-y-3">
                  {meeting.decisions.map((decision) => {
                    const status = decisionStatuses[decision.id] ?? decision.status;
                    return (
                      <div
                        key={decision.id}
                        className="rounded-md border border-border bg-background p-3.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              {decision.title}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                              {decision.description}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              type="button"
                              size="icon-sm"
                              variant={status === "accepted" ? "secondary" : "ghost"}
                              className="size-7 text-success"
                              onClick={() =>
                                setDecisionStatuses((p) => ({
                                  ...p,
                                  [decision.id]: "accepted",
                                }))
                              }
                              aria-label="Accept decision"
                            >
                              <Check className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              size="icon-sm"
                              variant={status === "rejected" ? "secondary" : "ghost"}
                              className="size-7 text-muted-foreground hover:text-destructive"
                              onClick={() =>
                                setDecisionStatuses((p) => ({
                                  ...p,
                                  [decision.id]: "rejected",
                                }))
                              }
                              aria-label="Reject decision"
                            >
                              <X className="size-3.5" />
                            </Button>
                          </div>
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          {decision.evidenceUtteranceIds.map((uttId) => {
                            const utt = meeting.utterances.find(
                              (u) => u.externalId === uttId,
                            );
                            return (
                              <button
                                key={uttId}
                                type="button"
                                onClick={() => jumpToEvidence([uttId])}
                                className="inline-flex cursor-pointer items-center gap-1 rounded border border-primary/25 bg-info-surface px-2 py-0.5 font-mono text-[10px] text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                              >
                                <Link2 className="size-2.5" />
                                {uttId}
                                {utt && ` · ${formatMs(utt.startMs)}`}
                              </button>
                            );
                          })}
                          <Badge
                            variant={status === "accepted" ? "success" : "secondary"}
                            className="ml-auto"
                          >
                            {status === "accepted" ? "Accepted" : "Dismissed"}
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="tasks">
              <ActionItemsTable
                items={items}
                onStatusChange={handleTaskStatus}
                onJumpToEvidence={jumpToEvidence}
              />
            </TabsContent>

            <TabsContent value="pipeline">
              <Card>
                <CardHeader>
                  <CardTitle>Durable processing trace (Inngest + AssemblyAI + Mastra)</CardTitle>
                </CardHeader>
                <CardContent>
                  <ol className="space-y-3">
                    {meeting.processingSteps.map((step, index) => (
                      <li
                        key={step.id}
                        className="flex items-start justify-between gap-4 rounded-md border border-border bg-background p-3.5"
                      >
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-success-surface font-mono text-[10px] font-semibold text-success">
                            {index + 1}
                          </span>
                          <div>
                            <p className="text-xs font-semibold text-foreground">
                              {step.label}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {step.detail}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono text-[11px] tabular-nums text-muted-foreground shrink-0">
                          {(step.durationMs / 1000).toFixed(2)}s
                        </span>
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Always-visible transcript panel for immediate evidence inspection */}
        <div className="xl:col-span-5">
          <TranscriptViewer
            utterances={meeting.utterances}
            highlightedIds={highlightedIds}
            onSelectTimestamp={(ms, id) => {
              setCurrentTimeMs(ms);
              setHighlightedIds([id]);
            }}
          />
        </div>
      </div>
    </div>
  );
}
