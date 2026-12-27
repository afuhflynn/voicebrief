"use client";

import { FileAudio, UploadCloud, X } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { MAX_AUDIO_BYTES } from "@/lib/contracts/meeting";
import { cn, formatFileSize } from "@/lib/utils";

export function AudioUploadDropzone({
  file,
  onSelect,
  onClear,
}: {
  file: File | null;
  onSelect: (file: File) => void;
  onClear: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function validateAndPick(candidate?: File | null) {
    setError(null);
    if (!candidate) return;
    if (candidate.size > MAX_AUDIO_BYTES) {
      setError("File exceeds the 100 MB limit.");
      return;
    }
    const isMedia =
      candidate.type.startsWith("audio/") ||
      candidate.type.startsWith("video/webm") ||
      candidate.type.startsWith("video/mp4") ||
      /\.(mp3|wav|m4a|ogg|flac|webm|mp4)$/i.test(candidate.name);
    if (!isMedia) {
      setError("Upload an audio file (MP3, WAV, M4A, WebM, OGG, or FLAC).");
      return;
    }
    onSelect(candidate);
  }

  return (
    <div className="space-y-3">
      <section
        aria-label="Audio file upload dropzone"
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          validateAndPick(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-10 text-center transition-colors",
          dragging
            ? "border-primary bg-primary-surface/60"
            : "border-border bg-card hover:border-primary/50 hover:bg-secondary/35",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept="audio/*,video/webm,video/mp4,.mp3,.wav,.m4a,.ogg,.flac,.webm"
          className="hidden"
          onChange={(e) => validateAndPick(e.target.files?.[0])}
        />

        {file ? (
          <div className="flex w-full max-w-md items-center justify-between gap-3 rounded-md border border-border bg-background px-4 py-3 text-left">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary-surface text-primary">
                <FileAudio className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{file.name}</p>
                <p className="font-mono text-xs text-muted-foreground">
                  {formatFileSize(file.size)} · {file.type || "audio"}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => {
                onClear();
                if (inputRef.current) inputRef.current.value = "";
              }}
              aria-label="Remove file"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex flex-col items-center justify-center text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md p-2"
          >
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-secondary text-primary">
              <UploadCloud className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-foreground">
              Drop a meeting recording here, or click to browse
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              MP3, WAV, M4A, WebM, OGG, or FLAC · up to 100 MB
            </p>
          </button>
        )}
      </section>

      {error ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
