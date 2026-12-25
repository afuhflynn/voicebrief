import { Badge } from "@/components/ui/badge";
import type {
  ActionItemPriority,
  ActionItemStatus,
  MeetingStatus,
} from "@/lib/contracts/meeting";

const MEETING_STATUS_META: Record<
  MeetingStatus,
  { label: string; variant: "secondary" | "info" | "success" | "warning" | "destructive"; dotClass: string }
> = {
  uploaded: { label: "Queued", variant: "secondary", dotClass: "bg-muted-foreground" },
  transcribing: { label: "Transcribing", variant: "info", dotClass: "bg-primary animate-pulse" },
  transcribed: { label: "Transcribed", variant: "info", dotClass: "bg-primary" },
  analyzing: { label: "Analyzing", variant: "warning", dotClass: "bg-warning animate-pulse" },
  ready: { label: "Ready", variant: "success", dotClass: "bg-success" },
  failed: { label: "Failed", variant: "destructive", dotClass: "bg-destructive" },
};

export function MeetingStatusBadge({ status }: { status: MeetingStatus }) {
  const meta = MEETING_STATUS_META[status];
  return (
    <Badge variant={meta.variant}>
      <span className={`size-1.5 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </Badge>
  );
}

const TASK_STATUS_META: Record<
  ActionItemStatus,
  { label: string; variant: "secondary" | "info" | "success" | "warning" | "destructive" }
> = {
  suggested: { label: "Needs approval", variant: "warning" },
  approved: { label: "Approved", variant: "info" },
  in_progress: { label: "In progress", variant: "default" as "info" },
  completed: { label: "Completed", variant: "success" },
  rejected: { label: "Rejected", variant: "secondary" },
};

export function TaskStatusBadge({ status }: { status: ActionItemStatus }) {
  const meta = TASK_STATUS_META[status];
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

const PRIORITY_META: Record<
  ActionItemPriority,
  { label: string; barClass: string }
> = {
  high: { label: "High", barClass: "text-destructive" },
  medium: { label: "Medium", barClass: "text-warning" },
  low: { label: "Low", barClass: "text-muted-foreground" },
};

export function PriorityLabel({ priority }: { priority: ActionItemPriority }) {
  const meta = PRIORITY_META[priority];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${meta.barClass}`}>
      <span className="inline-flex items-end gap-[2px] h-2.5" aria-hidden="true">
        <span className="w-[2px] h-1 rounded-full bg-current" />
        <span className={`w-[2px] h-1.5 rounded-full ${priority === "low" ? "bg-border" : "bg-current"}`} />
        <span className={`w-[2px] h-2.5 rounded-full ${priority === "high" ? "bg-current" : "bg-border"}`} />
      </span>
      {meta.label}
    </span>
  );
}
