"use client";

import { Mic, Pause, Play, RotateCcw, Square } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDuration, formatFileSize } from "@/lib/utils";

export interface RecordedAudioPayload {
  blob: Blob;
  fileName: string;
  mimeType: string;
  durationSeconds: number;
  previewUrl: string;
}

type RecorderPhase = "idle" | "recording" | "paused" | "recorded";

const BAR_COUNT = 36;

export function LiveRecorder({
  onRecorded,
  onClear,
}: {
  onRecorded: (payload: RecordedAudioPayload) => void;
  onClear: () => void;
}) {
  const [phase, setPhase] = useState<RecorderPhase>("idle");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [levels, setLevels] = useState<number[]>(() =>
    Array.from({ length: BAR_COUNT }, () => 0.08),
  );
  const [recorded, setRecorded] = useState<RecordedAudioPayload | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const elapsedRef = useRef<number>(0);

  const stopMeter = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const releaseTracks = useCallback(() => {
    stopMeter();
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
  }, [stopMeter]);

  useEffect(() => {
    return () => {
      releaseTracks();
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, [releaseTracks]);

  const startVisualizer = useCallback(() => {
    const analyser = analyserRef.current;
    if (!analyser) return;
    const buffer = new Uint8Array(analyser.frequencyBinCount);

    const draw = () => {
      analyser.getByteFrequencyData(buffer);
      const step = Math.max(1, Math.floor(buffer.length / BAR_COUNT));
      const next: number[] = [];
      for (let i = 0; i < BAR_COUNT; i++) {
        let sum = 0;
        for (let j = 0; j < step; j++) {
          sum += buffer[i * step + j] ?? 0;
        }
        const normalized = Math.min(1, Math.max(0.08, sum / (step * 210)));
        next.push(normalized);
      }
      setLevels(next);
      rafRef.current = requestAnimationFrame(draw);
    };
    rafRef.current = requestAnimationFrame(draw);
  }, []);

  async function handleStart() {
    setError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setError("Live recording is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioCtx = new AudioContext();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);
      audioCtxRef.current = audioCtx;
      analyserRef.current = analyser;

      const preferredTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/ogg;codecs=opus",
      ];
      const mimeType =
        preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) ?? "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      elapsedRef.current = 0;
      setElapsedSeconds(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const finalType = recorder.mimeType || "audio/webm";
        const ext = finalType.includes("mp4")
          ? "m4a"
          : finalType.includes("ogg")
            ? "ogg"
            : "webm";
        const blob = new Blob(chunksRef.current, { type: finalType });
        if (previewUrlRef.current) {
          URL.revokeObjectURL(previewUrlRef.current);
        }
        const previewUrl = URL.createObjectURL(blob);
        previewUrlRef.current = previewUrl;
        const stamp = new Date()
          .toISOString()
          .replace(/[:.]/g, "-")
          .slice(0, 19);
        const payload: RecordedAudioPayload = {
          blob,
          fileName: `voicebrief-recording-${stamp}.${ext}`,
          mimeType: finalType,
          durationSeconds: Math.max(1, elapsedRef.current),
          previewUrl,
        };
        setRecorded(payload);
        setPhase("recorded");
        setLevels(Array.from({ length: BAR_COUNT }, () => 0.14));
        onRecorded(payload);
        releaseTracks();
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setPhase("recording");
      startVisualizer();

      timerRef.current = window.setInterval(() => {
        elapsedRef.current += 1;
        setElapsedSeconds(elapsedRef.current);
      }, 1000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Microphone access was denied. Check browser permissions.",
      );
      releaseTracks();
    }
  }

  function handlePauseResume() {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;
    if (phase === "recording" && recorder.state === "recording") {
      recorder.pause();
      stopMeter();
      setPhase("paused");
    } else if (phase === "paused" && recorder.state === "paused") {
      recorder.resume();
      setPhase("recording");
      startVisualizer();
      timerRef.current = window.setInterval(() => {
        elapsedRef.current += 1;
        setElapsedSeconds(elapsedRef.current);
      }, 1000);
    }
  }

  function handleStop() {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }
  }

  function handleReset() {
    releaseTracks();
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setRecorded(null);
    setElapsedSeconds(0);
    elapsedRef.current = 0;
    setError(null);
    setLevels(Array.from({ length: BAR_COUNT }, () => 0.08));
    setPhase("idle");
    onClear();
  }

  return (
    <div className="space-y-4 rounded-lg border border-border bg-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {phase === "recording" ? (
            <Badge variant="amber">
              <span className="h-2 w-2 rounded-full bg-accent animate-recording-pulse" />
              Live capture
            </Badge>
          ) : phase === "paused" ? (
            <Badge variant="secondary">Paused</Badge>
          ) : phase === "recorded" ? (
            <Badge variant="success">Ready to process</Badge>
          ) : (
            <Badge variant="outline">Microphone idle</Badge>
          )}
          <span className="font-mono text-sm font-medium tabular-nums text-foreground">
            {formatDuration(elapsedSeconds)}
          </span>
        </div>

        {recorded ? (
          <span className="font-mono text-xs text-muted-foreground">
            {recorded.fileName} · {formatFileSize(recorded.blob.size)}
          </span>
        ) : null}
      </div>

      {/* Live Waveform Bars */}
      <div
        role="img"
        className="flex h-24 items-center justify-center gap-1 rounded-md border border-border/80 bg-background/70 px-4"
        aria-label="Audio level waveform"
      >
        {levels.map((level, idx) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed bar count
            key={idx}
            className="w-1.5 rounded-full transition-all duration-75"
            style={{
              height: `${Math.round(level * 100)}%`,
              backgroundColor:
                phase === "recording"
                  ? "var(--accent)"
                  : phase === "recorded"
                    ? "var(--primary)"
                    : "var(--border)",
            }}
          />
        ))}
      </div>

      {recorded ? (
        // biome-ignore lint/a11y/useMediaCaption: user-captured audio preview before transcription
        <audio
          controls
          src={recorded.previewUrl}
          className="h-10 w-full rounded-md"
        />
      ) : null}

      {error ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2.5">
        {phase === "idle" ? (
          <Button
            type="button"
            variant="recording"
            onClick={() => void handleStart()}
          >
            <Mic className="h-4 w-4" />
            Start recording
          </Button>
        ) : null}

        {phase === "recording" || phase === "paused" ? (
          <>
            <Button type="button" variant="outline" onClick={handlePauseResume}>
              {phase === "recording" ? (
                <>
                  <Pause className="h-4 w-4" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Resume
                </>
              )}
            </Button>
            <Button type="button" onClick={handleStop}>
              <Square className="h-3.5 w-3.5 fill-current" />
              Stop & attach audio
            </Button>
          </>
        ) : null}

        {phase === "recorded" ? (
          <Button type="button" variant="outline" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" />
            Record again
          </Button>
        ) : null}

        <p className="text-xs text-muted-foreground">
          Browser recordings upload straight to Convex storage and run the same
          Inngest + AssemblyAI + Mastra pipeline as uploaded files.
        </p>
      </div>
    </div>
  );
}
