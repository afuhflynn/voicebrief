"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FileAudio, Upload, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import {
  ALLOWED_AUDIO_EXTENSIONS,
  ALLOWED_AUDIO_MIME_TYPES,
  CreateMeetingFormSchema,
  MAX_AUDIO_SIZE_BYTES,
  type CreateMeetingFormValues,
} from "@/lib/contracts/meeting";
import { formatFileSize } from "@/lib/utils";
import { useConvexConfigured } from "@/components/providers/convex-client-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

export function AudioUploadForm() {
  const router = useRouter();
  const convexConfigured = useConvexConfigured();
  const [file, setFile] = React.useState<File | null>(null);
  const [fileError, setFileError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const form = useForm<CreateMeetingFormValues>({
    resolver: zodResolver(CreateMeetingFormSchema),
    defaultValues: {
      title: "",
      meetingDate: new Date().toISOString().slice(0, 10),
    },
  });

  const handleFilePick = (selected: File | null) => {
    setFileError(null);
    if (!selected) {
      setFile(null);
      return;
    }

    const mime = selected.type.toLowerCase();
    const validMime = (ALLOWED_AUDIO_MIME_TYPES as readonly string[]).includes(mime);
    const validExt = ALLOWED_AUDIO_EXTENSIONS.some((ext) =>
      selected.name.toLowerCase().endsWith(ext),
    );

    if (!validMime && !validExt) {
      setFileError(
        `Unsupported file format. Please upload ${ALLOWED_AUDIO_EXTENSIONS.join(", ")}.`,
      );
      return;
    }

    if (selected.size <= 0 || selected.size > MAX_AUDIO_SIZE_BYTES) {
      setFileError("Audio file must be between 1 byte and 100 MB.");
      return;
    }

    setFile(selected);
    if (!form.getValues("title")) {
      const derived = selected.name
        .replace(/\.[^.]+$/, "")
        .replace(/[-_]+/g, " ")
        .trim();
      form.setValue("title", derived.slice(0, 120));
    }
  };

  const onSubmit = async (values: CreateMeetingFormValues) => {
    if (!file) {
      setFileError("Select an audio recording before submitting.");
      return;
    }

    if (!convexConfigured) {
      toast.info(
        "Connect Convex (`pnpm convex:dev`) to upload live audio. Opening demo workspace instead.",
      );
      router.push("/demo");
      return;
    }

    setSubmitting(true);
    try {
      toast.success(
        `Validated "${values.title}" (${formatFileSize(file.size)}). Sign in and configure Convex + AssemblyAI keys to run the live pipeline.`,
      );
      router.push("/meetings");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>Upload meeting recording</CardTitle>
        <CardDescription>
          Files are uploaded privately to Convex Storage, transcribed with
          AssemblyAI speaker diarization, and analyzed by Mastra inside a
          durable Inngest workflow.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!convexConfigured && (
          <div className="mb-5 flex items-start gap-2.5 rounded-md border border-warning/30 bg-warning-surface p-3 text-xs">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-warning-foreground dark:text-warning" />
            <p className="text-muted-foreground">
              Convex environment variables are not configured in this session.
              Validation works locally, and you can inspect the full pipeline
              in the interactive <span className="font-medium text-foreground">Demo Workspace</span>.
            </p>
          </div>
        )}

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="meeting-title">Meeting title</Label>
            <Input
              id="meeting-title"
              placeholder="e.g. Q1 Product Roadmap Sync"
              {...form.register("title")}
            />
            {form.formState.errors.title && (
              <p className="text-xs text-destructive">
                {form.formState.errors.title.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="meeting-date">Meeting date (for deadline grounding)</Label>
            <Input
              id="meeting-date"
              type="date"
              className="w-full sm:w-52 font-mono text-xs"
              {...form.register("meetingDate")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="audio-file">Audio recording</Label>
            <label
              htmlFor="audio-file"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFilePick(e.dataTransfer.files[0] ?? null);
              }}
              className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-border bg-background px-6 py-10 text-center transition-colors hover:border-primary/50 hover:bg-secondary/35"
            >
              <input
                id="audio-file"
                type="file"
                accept={ALLOWED_AUDIO_EXTENSIONS.join(",")}
                className="sr-only"
                onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
              />
              {file ? (
                <div className="space-y-1.5">
                  <FileAudio className="mx-auto size-7 text-primary" />
                  <p className="text-sm font-medium text-foreground">
                    {file.name}
                  </p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {formatFileSize(file.size)} · Click to replace
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Upload className="mx-auto size-6 text-muted-foreground" />
                  <p className="text-sm font-medium text-foreground">
                    Drop an audio file here, or browse
                  </p>
                  <p className="text-xs text-muted-foreground">
                    MP3, M4A, WAV, WEBM, OGG, or FLAC · up to 100 MB
                  </p>
                </div>
              )}
            </label>
            {fileError && (
              <p className="text-xs text-destructive">{fileError}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Queueing…" : "Upload & analyze"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
