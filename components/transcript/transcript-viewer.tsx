"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn, formatTimestampMs } from "@/lib/utils";

export interface TranscriptLine {
  id: string;
  speaker: string;
  text: string;
  startMs: number;
  endMs: number;
}

const SPEAKER_COLORS = [
  "bg-primary-surface text-primary border-primary/20",
  "bg-accent-surface text-accent-foreground dark:text-accent border-accent/25",
  "bg-secondary text-secondary-foreground border-border",
  "bg-success-surface text-success border-success/20",
];

export function TranscriptViewer({
  utterances,
  highlightedMs,
  onJumpToMs,
}: {
  utterances: TranscriptLine[];
  highlightedMs?: number | null;
  onJumpToMs?: (ms: number) => void;
}) {
  const [search, setSearch] = useState("");

  const speakerPalette = useMemo(() => {
    const map = new Map<string, string>();
    let idx = 0;
    for (const u of utterances) {
      if (!map.has(u.speaker)) {
        map.set(u.speaker, SPEAKER_COLORS[idx % SPEAKER_COLORS.length]);
        idx += 1;
      }
    }
    return map;
  }, [utterances]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return utterances;
    return utterances.filter(
      (u) =>
        u.text.toLowerCase().includes(q) || u.speaker.toLowerCase().includes(q),
    );
  }, [utterances, search]);

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search speaker or transcript text..."
          className="pl-9"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No transcript lines match your search.
        </div>
      ) : (
        <div className="divide-y divide-border rounded-lg border border-border bg-card">
          {filtered.map((line) => {
            const isHighlighted =
              highlightedMs !== null &&
              highlightedMs !== undefined &&
              Math.abs(line.startMs - highlightedMs) < 3500;
            const speakerStyle =
              speakerPalette.get(line.speaker) ?? SPEAKER_COLORS[0];

            return (
              <div
                key={line.id}
                className={cn(
                  "flex flex-col gap-2 p-4 transition-colors sm:flex-row sm:items-start sm:gap-4",
                  isHighlighted && "bg-accent-surface/65",
                )}
              >
                <div className="flex shrink-0 items-center gap-2 sm:w-36 sm:flex-col sm:items-start sm:gap-1.5">
                  <span
                    className={cn(
                      "inline-flex rounded-sm border px-2 py-0.5 text-[11px] font-semibold",
                      speakerStyle,
                    )}
                  >
                    {line.speaker}
                  </span>
                  <button
                    type="button"
                    onClick={() => onJumpToMs?.(line.startMs)}
                    className="font-mono text-[11px] text-muted-foreground underline-offset-2 hover:text-primary hover:underline"
                  >
                    {formatTimestampMs(line.startMs)}
                  </button>
                </div>
                <p className="flex-1 text-sm leading-relaxed text-foreground/92">
                  {line.text}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
