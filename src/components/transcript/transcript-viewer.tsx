"use client";

import * as React from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  cn,
  formatMs,
  formatSpeakerLabel,
  getSpeakerBadgeClass,
} from "@/lib/utils";

export interface TranscriptRow {
  externalId: string;
  speakerId: string;
  speakerName?: string;
  text: string;
  startMs: number;
  endMs: number;
  confidence?: number;
}

export function TranscriptViewer({
  utterances,
  highlightedIds,
  onSelectTimestamp,
}: {
  utterances: TranscriptRow[];
  highlightedIds: string[];
  onSelectTimestamp: (ms: number, utteranceId: string) => void;
}) {
  const [query, setQuery] = React.useState("");
  const rowRefs = React.useRef<Record<string, HTMLDivElement | null>>({});

  React.useEffect(() => {
    const firstId = highlightedIds[0];
    if (!firstId) return;
    const node = rowRefs.current[firstId];
    if (node) {
      node.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [highlightedIds]);

  const filtered = React.useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return utterances;
    return utterances.filter(
      (u) =>
        u.text.toLowerCase().includes(trimmed) ||
        (u.speakerName ?? u.speakerId).toLowerCase().includes(trimmed) ||
        u.externalId.toLowerCase().includes(trimmed),
    );
  }, [utterances, query]);

  return (
    <div className="flex flex-col rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold tracking-[-0.015em]">
            Transcript
          </h3>
          <p className="text-xs text-muted-foreground tabular-nums">
            {utterances.length} speaker-labelled utterances
          </p>
        </div>
        <div className="relative w-52 sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter speaker or text…"
            className="h-8 pl-8 text-xs"
          />
        </div>
      </div>

      <div className="max-h-[560px] divide-y divide-border/70 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-xs text-muted-foreground">
            No utterances match &ldquo;{query}&rdquo;.
          </div>
        ) : (
          filtered.map((utt) => {
            const isHighlighted = highlightedIds.includes(utt.externalId);
            return (
              <div
                key={utt.externalId}
                ref={(el) => {
                  rowRefs.current[utt.externalId] = el;
                }}
                onClick={() => onSelectTimestamp(utt.startMs, utt.externalId)}
                className={cn(
                  "group cursor-pointer px-4 py-3.5 transition-colors hover:bg-secondary/45",
                  isHighlighted && "evidence-highlight",
                )}
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium",
                        getSpeakerBadgeClass(utt.speakerId),
                      )}
                    >
                      {utt.speakerName ?? formatSpeakerLabel(utt.speakerId)}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                      {formatMs(utt.startMs)}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-muted-foreground/75 opacity-80 group-hover:opacity-100">
                    {utt.externalId}
                  </span>
                </div>
                <p className="text-[13px] leading-relaxed text-foreground/90">
                  {utt.text}
                </p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
