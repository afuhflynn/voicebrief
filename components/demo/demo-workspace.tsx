"use client";

import {
  ArrowLeft,
  AudioLines,
  CheckCircle2,
  Circle,
  Clock,
  FileAudio,
  Mic,
  Quote,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { LiveRecorder } from "@/components/meetings/live-recorder";
import { StatusBadge } from "@/components/meetings/status-badge";
import { TranscriptViewer } from "@/components/transcript/transcript-viewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DEMO_MEETINGS,
  DEMO_WORKSPACE,
  type DemoActionItem,
} from "@/lib/demo-data";
import {
  cn,
  formatDuration,
  formatRelativeDate,
  formatTimestampMs,
} from "@/lib/utils";

export function DemoWorkspace() {
  const [selectedId, setSelectedId] = useState(DEMO_MEETINGS[0].id);
  const [activeTab, setActiveTab] = useState("brief");
  const [highlightedMs, setHighlightedMs] = useState<number | null>(null);
  const [showRecorder, setShowRecorder] = useState(false);
  const [actionOverrides, setActionOverrides] = useState<
    Record<string, DemoActionItem["status"]>
  >({});

  const selected = useMemo(
    () => DEMO_MEETINGS.find((m) => m.id === selectedId) ?? DEMO_MEETINGS[0],
    [selectedId],
  );

  function jumpToTranscript(ms: number) {
    setHighlightedMs(ms);
    setActiveTab("transcript");
  }

  function cycleTaskStatus(item: DemoActionItem) {
    const current = actionOverrides[item.id] ?? item.status;
    const next: DemoActionItem["status"] =
      current === "open"
        ? "in_progress"
        : current === "in_progress"
          ? "done"
          : "open";
    setActionOverrides((prev) => ({ ...prev, [item.id]: next }));
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </Link>
            <span className="text-border">/</span>
            <span className="flex items-center gap-2 font-serif text-lg font-medium">
              <AudioLines className="h-4 w-4 text-primary" />
              VoiceBrief
            </span>
            <Badge variant="amber">Local Sample Data</Badge>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              size="sm"
              variant={showRecorder ? "outline" : "recording"}
              onClick={() => setShowRecorder((v) => !v)}
            >
              <Mic className="h-3.5 w-3.5" />
              {showRecorder ? "Hide mic studio" : "Test live recorder"}
            </Button>
            <Button asChild size="sm">
              <Link href="/sign-up">Sign up for live workspace</Link>
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        {showRecorder ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl">
                Live Browser Recording Tester
              </h2>
              <p className="text-xs text-muted-foreground">
                Local preview only — sign in to persist to Convex storage.
              </p>
            </div>
            <LiveRecorder onRecorded={() => {}} onClear={() => {}} />
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left column: Meetings + Team preview */}
          <aside className="space-y-5 lg:col-span-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">
                    {DEMO_WORKSPACE.name}
                  </CardTitle>
                  <Badge variant="secondary">Org preview</Badge>
                </div>
                <p className="font-mono text-[11px] text-muted-foreground">
                  /{DEMO_WORKSPACE.slug}
                </p>
              </CardHeader>
              <CardContent className="space-y-2">
                {DEMO_WORKSPACE.members.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between rounded-md border border-border/70 bg-background px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-medium">{m.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {m.title}
                      </p>
                    </div>
                    <Badge variant="outline" className="capitalize">
                      {m.role}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            <div className="space-y-2">
              <p className="px-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Sample meetings
              </p>
              {DEMO_MEETINGS.map((m) => {
                const active = m.id === selected.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(m.id);
                      setHighlightedMs(null);
                      setActiveTab("brief");
                    }}
                    className={cn(
                      "w-full rounded-lg border p-4 text-left transition-colors",
                      active
                        ? "border-primary/40 bg-card shadow-xs"
                        : "border-border bg-card/50 hover:bg-card",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={m.status} />
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {formatDuration(m.durationSeconds)}
                      </span>
                    </div>
                    <p className="mt-2 font-serif text-lg leading-snug">
                      {m.title}
                    </p>
                    <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
                      {m.source === "live_recording" ? (
                        <Mic className="h-3 w-3 text-accent" />
                      ) : (
                        <FileAudio className="h-3 w-3 text-primary" />
                      )}
                      <span>
                        {m.source === "live_recording"
                          ? "Live recording"
                          : "Uploaded audio"}
                      </span>
                      <span>·</span>
                      <span>{formatRelativeDate(m.createdAt)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right column: Active Meeting Brief */}
          <section className="space-y-5 lg:col-span-8">
            <Card>
              <CardHeader className="border-b border-border pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={selected.status} />
                    <Badge variant="outline">
                      {selected.source === "live_recording"
                        ? "Live recording"
                        : "Upload"}
                    </Badge>
                  </div>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
                    <Users className="h-3.5 w-3.5" />
                    {selected.speakerCount} speakers ·{" "}
                    <Clock className="h-3.5 w-3.5" />
                    {formatDuration(selected.durationSeconds)}
                  </span>
                </div>
                <h1 className="mt-2 font-serif text-3xl font-normal tracking-tight">
                  {selected.title}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {selected.description}
                </p>
              </CardHeader>

              <CardContent className="pt-4">
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList>
                    <TabsTrigger value="brief">
                      <Sparkles className="h-3.5 w-3.5" />
                      Brief &amp; Decisions ({selected.decisions.length})
                    </TabsTrigger>
                    <TabsTrigger value="transcript">
                      Transcript ({selected.utterances.length})
                    </TabsTrigger>
                    <TabsTrigger value="actions">
                      Action Items ({selected.actionItems.length})
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="brief" className="space-y-6">
                    <div className="rounded-md border border-border/80 bg-background/70 p-4">
                      <p className="font-mono text-[10px] uppercase tracking-widest text-primary">
                        Executive summary
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-foreground/92">
                        {selected.executiveSummary}
                      </p>
                    </div>

                    {selected.decisions.length > 0 ? (
                      <div className="space-y-3">
                        <h3 className="font-serif text-xl">Key Decisions</h3>
                        {selected.decisions.map((d) => (
                          <div
                            key={d.id}
                            className="rounded-lg border border-border bg-card p-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-semibold">
                                {d.summary}
                              </p>
                              <button
                                type="button"
                                onClick={() => jumpToTranscript(d.timestampMs)}
                                className="rounded-sm bg-primary-surface px-2 py-0.5 font-mono text-[11px] font-medium text-primary hover:underline"
                              >
                                {formatTimestampMs(d.timestampMs)} ·{" "}
                                {d.speakerLabel}
                              </button>
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                              {d.rationale}
                            </p>
                            <div className="mt-3 flex items-start gap-2 rounded-md border-l-2 border-accent bg-background/80 px-3 py-2 text-xs italic text-muted-foreground">
                              <Quote className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
                              &ldquo;{d.sourceQuote}&rdquo;
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {selected.keyTakeaways.length > 0 ? (
                      <div className="space-y-2">
                        <h3 className="font-serif text-xl">Takeaways</h3>
                        <ul className="space-y-1.5 text-sm text-foreground/90">
                          {selected.keyTakeaways.map((t) => (
                            <li key={t} className="flex items-start gap-2">
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                              <span>{t}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </TabsContent>

                  <TabsContent value="transcript">
                    <TranscriptViewer
                      utterances={selected.utterances}
                      highlightedMs={highlightedMs}
                      onJumpToMs={(ms) => setHighlightedMs(ms)}
                    />
                  </TabsContent>

                  <TabsContent value="actions" className="space-y-2.5">
                    {selected.actionItems.length === 0 ? (
                      <p className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                        Action items appear once extraction finishes.
                      </p>
                    ) : (
                      selected.actionItems.map((item) => {
                        const status = actionOverrides[item.id] ?? item.status;
                        return (
                          <div
                            key={item.id}
                            className="flex items-start justify-between gap-3 rounded-lg border border-border bg-background/60 p-4"
                          >
                            <div className="flex items-start gap-3">
                              <button
                                type="button"
                                onClick={() => cycleTaskStatus(item)}
                                className="mt-0.5 text-muted-foreground transition-colors hover:text-primary"
                                aria-label="Toggle action item status"
                              >
                                {status === "done" ? (
                                  <CheckCircle2 className="h-5 w-5 text-success" />
                                ) : (
                                  <Circle className="h-5 w-5" />
                                )}
                              </button>
                              <div>
                                <p
                                  className={cn(
                                    "text-sm font-medium",
                                    status === "done" &&
                                      "text-muted-foreground line-through",
                                  )}
                                >
                                  {item.title}
                                </p>
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                  <span>{item.ownerName}</span>
                                  <span>·</span>
                                  <span>Due {item.dueDateLabel}</span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      jumpToTranscript(item.timestampMs)
                                    }
                                    className="font-mono text-[11px] text-primary hover:underline"
                                  >
                                    {formatTimestampMs(item.timestampMs)}
                                  </button>
                                </div>
                              </div>
                            </div>
                            <Badge
                              variant={
                                status === "done"
                                  ? "success"
                                  : status === "in_progress"
                                    ? "amber"
                                    : item.priority === "high"
                                      ? "destructive"
                                      : "secondary"
                              }
                            >
                              {status === "in_progress"
                                ? "In progress"
                                : status}
                            </Badge>
                          </div>
                        );
                      })
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
}
