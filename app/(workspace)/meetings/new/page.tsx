"use client";

import { useMutation } from "convex/react";
import { ArrowLeft, Loader2, Mic, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AudioUploadDropzone } from "@/components/meetings/audio-upload-dropzone";
import {
  LiveRecorder,
  type RecordedAudioPayload,
} from "@/components/meetings/live-recorder";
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
import { Input, Label, Textarea } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { authClient } from "@/lib/auth-client";

function CaptureStudioLive() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode =
    searchParams.get("mode") === "upload" ? "upload" : "record";

  const { data: activeOrg } = authClient.useActiveOrganization();
  const generateUploadUrl = useMutation(api.meetings.generateUploadUrl);
  const createMeetingFromUpload = useMutation(
    api.meetings.createMeetingFromUpload,
  );

  const [mode, setMode] = useState<"record" | "upload">(initialMode);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [recorded, setRecorded] = useState<RecordedAudioPayload | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [stageLabel, setStageLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const hasAudio =
    mode === "record" ? Boolean(recorded) : Boolean(uploadedFile);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!activeOrg?.id) {
      setError("Select or create a workspace before saving a recording.");
      return;
    }

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      setError("Add a meeting title (at least 2 characters).");
      return;
    }

    const blob = mode === "record" ? recorded?.blob : uploadedFile;
    const fileName =
      mode === "record" ? recorded?.fileName : uploadedFile?.name;
    const mimeType =
      mode === "record"
        ? recorded?.mimeType || "audio/webm"
        : uploadedFile?.type || "audio/mpeg";
    const durationSeconds =
      mode === "record" ? recorded?.durationSeconds : undefined;

    if (!blob || !fileName) {
      setError(
        mode === "record"
          ? "Record audio and click Stop & attach audio first."
          : "Choose an audio file to upload.",
      );
      return;
    }

    setSubmitting(true);
    try {
      setStageLabel("Requesting secure upload URL...");
      const uploadUrl = await generateUploadUrl({
        organizationId: activeOrg.id,
      });

      setStageLabel("Uploading audio to Convex Storage...");
      const uploadRes = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": mimeType },
        body: blob,
      });
      if (!uploadRes.ok) {
        throw new Error(`Audio upload failed (${uploadRes.status}).`);
      }
      const { storageId } = (await uploadRes.json()) as {
        storageId: Id<"_storage">;
      };

      setStageLabel("Creating meeting record...");
      const created = await createMeetingFromUpload({
        organizationId: activeOrg.id,
        title: trimmedTitle,
        description: description.trim() || undefined,
        source: mode === "record" ? "live_recording" : "upload",
        storageId,
        fileName,
        mimeType,
        fileSizeBytes: blob.size,
        durationSeconds,
      });

      setStageLabel("Dispatching Inngest pipeline...");
      await fetch("/api/meetings/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          meetingId: created.meetingId,
          organizationId: created.organizationId,
          reason: mode === "record" ? "live_recording" : "upload",
        }),
      }).catch(() => {
        // Meeting is already saved; user can re-queue from the meeting detail page if Inngest isn't running yet.
      });

      router.push(`/meetings/${created.meetingId}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not submit meeting audio.",
      );
    } finally {
      setSubmitting(false);
      setStageLabel(null);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/meetings"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to meetings
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-normal tracking-tight sm:text-4xl">
          Capture Studio
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Record live from your microphone or upload a meeting file. Both feed
          the exact same durable AssemblyAI &amp; Mastra pipeline.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-xl font-normal">
              1. Meeting details
            </CardTitle>
            <CardDescription>
              Shared inside{" "}
              <span className="font-medium text-foreground">
                {activeOrg?.name ?? "your active workspace"}
              </span>
              .
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="meeting-title">Title</Label>
              <Input
                id="meeting-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Weekly Product & Launch Sync"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="meeting-desc">Context (optional)</Label>
              <Textarea
                id="meeting-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Agenda highlights, participants, or client context..."
              />
            </div>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <p className="font-serif text-xl">2. Audio source</p>
          <Tabs
            value={mode}
            onValueChange={(v) => setMode(v as "record" | "upload")}
          >
            <TabsList>
              <TabsTrigger value="record">
                <Mic className="h-3.5 w-3.5 text-accent" />
                Live browser recording
              </TabsTrigger>
              <TabsTrigger value="upload">
                <Upload className="h-3.5 w-3.5 text-primary" />
                Upload audio file
              </TabsTrigger>
            </TabsList>

            <TabsContent value="record">
              <LiveRecorder
                onRecorded={(p) => setRecorded(p)}
                onClear={() => setRecorded(null)}
              />
            </TabsContent>

            <TabsContent value="upload">
              <AudioUploadDropzone
                file={uploadedFile}
                onSelect={(f) => setUploadedFile(f)}
                onClear={() => setUploadedFile(null)}
              />
            </TabsContent>
          </Tabs>
        </div>

        {error ? (
          <p className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4">
          <div className="text-xs text-muted-foreground">
            {stageLabel ? (
              <span className="inline-flex items-center gap-2 text-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                {stageLabel}
              </span>
            ) : hasAudio ? (
              "Audio attached and ready for durable processing."
            ) : (
              "Attach a recording or uploaded audio file to continue."
            )}
          </div>
          <Button type="submit" disabled={submitting || !hasAudio}>
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Starting pipeline...
              </>
            ) : (
              "Save & transcribe"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}

function CaptureStudioPreview() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2">
        <Badge variant="amber">Local Recorder Preview</Badge>
        <h1 className="font-serif text-3xl font-normal tracking-tight">
          Capture Studio
        </h1>
        <p className="text-sm text-muted-foreground">
          Test live microphone capture below. Connect Convex env vars to upload
          and trigger the AssemblyAI + Mastra pipeline.
        </p>
      </div>
      <LiveRecorder onRecorded={() => {}} onClear={() => {}} />
    </div>
  );
}

export default function NewMeetingPage() {
  if (!isConvexConfigured()) return <CaptureStudioPreview />;
  return <CaptureStudioLive />;
}
