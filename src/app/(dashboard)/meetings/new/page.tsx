import type { Metadata } from "next";
import { AudioUploadForm } from "@/components/meetings/audio-upload-form";

export const metadata: Metadata = {
  title: "New Recording",
};

export default function NewMeetingPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
          Ingest
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-[-0.025em]">
          New recording
        </h1>
      </div>
      <AudioUploadForm />
    </div>
  );
}
