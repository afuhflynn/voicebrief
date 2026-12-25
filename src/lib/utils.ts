import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatShortDate(timestampOrIso: number | string): string {
  const date =
    typeof timestampOrIso === "number"
      ? new Date(timestampOrIso)
      : new Date(`${timestampOrIso}T00:00:00Z`);

  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

const SPEAKER_BADGE_STYLES = [
  "bg-[oklch(0.46_0.095_190/0.12)] text-[oklch(0.36_0.09_190)] dark:bg-[oklch(0.72_0.11_188/0.16)] dark:text-[oklch(0.78_0.10_188)] border-[oklch(0.46_0.095_190/0.22)]",
  "bg-[oklch(0.56_0.13_70/0.12)] text-[oklch(0.42_0.11_65)] dark:bg-[oklch(0.76_0.12_75/0.15)] dark:text-[oklch(0.82_0.11_75)] border-[oklch(0.56_0.13_70/0.22)]",
  "bg-[oklch(0.48_0.11_155/0.12)] text-[oklch(0.36_0.09_155)] dark:bg-[oklch(0.72_0.12_155/0.15)] dark:text-[oklch(0.78_0.11_155)] border-[oklch(0.48_0.11_155/0.22)]",
  "bg-[oklch(0.50_0.10_240/0.12)] text-[oklch(0.38_0.09_240)] dark:bg-[oklch(0.72_0.09_240/0.15)] dark:text-[oklch(0.80_0.08_240)] border-[oklch(0.50_0.10_240/0.22)]",
] as const;

export function getSpeakerBadgeClass(speakerId: string): string {
  const code = speakerId.charCodeAt(speakerId.length - 1) || 0;
  return SPEAKER_BADGE_STYLES[code % SPEAKER_BADGE_STYLES.length]!;
}

export function formatSpeakerLabel(speakerId: string): string {
  if (/^[A-Z]$/.test(speakerId)) {
    return `Speaker ${speakerId}`;
  }
  return speakerId;
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
