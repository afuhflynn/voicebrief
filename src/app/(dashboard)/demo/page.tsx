import type { Metadata } from "next";
import { DemoWorkspaceClient } from "@/components/meetings/demo-workspace-client";

export const metadata: Metadata = {
  title: "Demo Workspace",
  description:
    "Explore VoiceBrief's interactive traceable intelligence workspace.",
};

export default function DemoPage() {
  return <DemoWorkspaceClient />;
}
