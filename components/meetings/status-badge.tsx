import { AlertCircle, CheckCircle2, Loader2, Radio } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { MeetingStatus } from "@/lib/contracts/meeting";

const STATUS_CONFIG: Record<
  MeetingStatus,
  {
    label: string;
    variant: "default" | "amber" | "success" | "destructive" | "secondary";
    icon: "radio" | "spinner" | "check" | "alert";
  }
> = {
  recording: { label: "Recording", variant: "amber", icon: "radio" },
  uploading: { label: "Uploading", variant: "amber", icon: "spinner" },
  queued: { label: "Queued", variant: "secondary", icon: "spinner" },
  transcribing: { label: "Transcribing", variant: "amber", icon: "spinner" },
  extracting: { label: "Extracting", variant: "amber", icon: "spinner" },
  ready: { label: "Ready", variant: "success", icon: "check" },
  failed: { label: "Failed", variant: "destructive", icon: "alert" },
};

export function StatusBadge({ status }: { status: MeetingStatus }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.queued;
  return (
    <Badge variant={cfg.variant}>
      {cfg.icon === "radio" ? (
        <Radio className="h-3 w-3 animate-recording-pulse" />
      ) : cfg.icon === "spinner" ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : cfg.icon === "check" ? (
        <CheckCircle2 className="h-3 w-3" />
      ) : (
        <AlertCircle className="h-3 w-3" />
      )}
      {cfg.label}
    </Badge>
  );
}
