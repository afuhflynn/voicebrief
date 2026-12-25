"use client";

import * as React from "react";
import { Pause, Play, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, formatMs } from "@/lib/utils";

interface WaveformBarProps {
  durationMs: number;
  currentTimeMs: number;
  onSeek: (ms: number) => void;
  markers?: Array<{ id: string; startMs: number; label: string }>;
  filename?: string;
}

const BARS = [
  24, 38, 62, 48, 76, 88, 52, 34, 68, 92, 74, 44, 32, 58, 84, 66, 40, 28, 72,
  94, 56, 42, 64, 82, 46, 30, 54, 78, 90, 60, 38, 70, 86, 50, 34, 62, 80, 44,
  28, 58, 76, 48, 36, 66, 88, 52, 30, 46,
];

export function AudioWaveformBar({
  durationMs,
  currentTimeMs,
  onSeek,
  markers = [],
  filename,
}: WaveformBarProps) {
  const [playing, setPlaying] = React.useState(false);

  React.useEffect(() => {
    if (!playing) return;
    const interval = window.setInterval(() => {
      onSeek(
        currentTimeMs + 500 >= durationMs ? 0 : currentTimeMs + 500,
      );
    }, 500);
    return () => window.clearInterval(interval);
  }, [playing, currentTimeMs, durationMs, onSeek]);

  const progress = durationMs > 0 ? Math.min(1, currentTimeMs / durationMs) : 0;

  return (
    <div className="rounded-lg border border-border bg-card px-4 py-3">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          size="icon-sm"
          variant="default"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "Pause playback preview" : "Play playback preview"}
          className="rounded-full shrink-0"
        >
          {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5 ml-0.5" />}
        </Button>

        <div className="flex-1 min-w-0">
          <div className="relative flex h-9 items-center gap-[3px]">
            {BARS.map((height, idx) => {
              const barRatio = idx / (BARS.length - 1);
              const isPast = barRatio <= progress;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSeek(Math.round(barRatio * durationMs))}
                  className={cn(
                    "flex-1 cursor-pointer rounded-full transition-colors",
                    isPast
                      ? "bg-primary"
                      : "bg-border hover:bg-muted-foreground/45",
                  )}
                  style={{ height: `${Math.max(18, height)}%` }}
                  aria-label={`Jump to ${formatMs(Math.round(barRatio * durationMs))}`}
                />
              );
            })}

            {markers.map((marker) => {
              const leftPct =
                durationMs > 0
                  ? Math.min(98, Math.max(0, (marker.startMs / durationMs) * 100))
                  : 0;
              return (
                <button
                  key={marker.id}
                  type="button"
                  title={`${formatMs(marker.startMs)} — ${marker.label}`}
                  onClick={() => onSeek(marker.startMs)}
                  className="absolute -bottom-1 size-1.5 -translate-x-1/2 rounded-full bg-warning ring-2 ring-card cursor-pointer"
                  style={{ left: `${leftPct}%` }}
                />
              );
            })}
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 shrink-0 text-muted-foreground">
          <Volume2 className="size-3.5" />
          <span className="font-mono text-xs tabular-nums text-foreground">
            {formatMs(currentTimeMs)}
          </span>
          <span className="font-mono text-xs tabular-nums">/ {formatMs(durationMs)}</span>
        </div>
      </div>

      {filename && (
        <div className="mt-2 flex items-center justify-between border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
          <span className="font-mono truncate">{filename}</span>
          <span>Click any waveform bar or evidence citation to jump</span>
        </div>
      )}
    </div>
  );
}
