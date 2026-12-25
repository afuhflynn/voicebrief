"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ALL_DEMO_ACTION_ITEMS, type DemoActionItem } from "@/lib/demo-data";
import type { ActionItemStatus } from "@/lib/contracts/meeting";
import { ActionItemsTable } from "@/components/tasks/action-items-table";

export default function TasksPage() {
  const router = useRouter();
  const [items, setItems] = React.useState<DemoActionItem[]>(
    ALL_DEMO_ACTION_ITEMS,
  );

  const handleStatus = (id: string, status: ActionItemStatus) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item)),
    );
    toast.success(`Task marked as ${status.replace("_", " ")}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
          Execution
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-[-0.025em]">
          Action items
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          AI-suggested tasks require explicit human approval before becoming
          active commitments.
        </p>
      </div>

      <ActionItemsTable
        items={items}
        showMeetingColumn
        onStatusChange={handleStatus}
        onJumpToEvidence={() => router.push("/demo")}
      />
    </div>
  );
}
