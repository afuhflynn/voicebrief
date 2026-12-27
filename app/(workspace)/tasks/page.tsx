"use client";

import { useMutation, useQuery } from "convex/react";
import { CheckCircle2, Circle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { isConvexConfigured } from "@/components/providers/convex-client-provider";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/convex/_generated/api";
import { authClient } from "@/lib/auth-client";
import type { ActionItemStatus } from "@/lib/contracts/meeting";
import { cn } from "@/lib/utils";

const FILTERS: { label: string; value: ActionItemStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Open", value: "open" },
  { label: "In progress", value: "in_progress" },
  { label: "Done", value: "done" },
];

function TasksLive() {
  const { data: activeOrg } = authClient.useActiveOrganization();
  const [filter, setFilter] = useState<ActionItemStatus | "all">("all");
  const items = useQuery(
    api.actionItems.listActionItems,
    activeOrg?.id
      ? {
          organizationId: activeOrg.id,
          status: filter === "all" ? undefined : filter,
        }
      : "skip",
  );
  const updateActionItem = useMutation(api.actionItems.updateActionItem);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-primary">
            {activeOrg?.name ?? "Workspace"}
          </p>
          <h1 className="mt-1 font-serif text-3xl font-normal tracking-tight">
            Action Items
          </h1>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setFilter(f.value)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                filter === f.value
                  ? "border-primary bg-primary-surface text-primary"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {!activeOrg ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Select a workspace to see team action items.
          </CardContent>
        </Card>
      ) : (items ?? []).length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No action items match this filter yet.
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y divide-border">
            {(items ?? []).map((item) => (
              <div
                key={item._id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      void updateActionItem({
                        actionItemId: item._id,
                        status: item.status === "done" ? "open" : "done",
                      })
                    }
                    className="mt-0.5 text-muted-foreground hover:text-primary"
                    aria-label="Toggle action item status"
                  >
                    {item.status === "done" ? (
                      <CheckCircle2 className="h-5 w-5 text-success" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={cn(
                        "text-sm font-medium",
                        item.status === "done" &&
                          "text-muted-foreground line-through",
                      )}
                    >
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      <Link
                        href={`/meetings/${item.meetingId}`}
                        className="text-primary hover:underline"
                      >
                        {item.meetingTitle}
                      </Link>
                      {item.ownerName ? ` · ${item.ownerName}` : ""}
                      {item.dueDateLabel ? ` · Due ${item.dueDateLabel}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      item.priority === "high"
                        ? "destructive"
                        : item.priority === "medium"
                          ? "amber"
                          : "secondary"
                    }
                    className="capitalize"
                  >
                    {item.priority}
                  </Badge>
                  <Badge
                    variant={item.status === "done" ? "success" : "outline"}
                    className="capitalize"
                  >
                    {item.status.replace("_", " ")}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

export default function TasksPage() {
  if (!isConvexConfigured()) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Connect Convex env vars to track shared team tasks, or explore the{" "}
          <Link href="/demo" className="text-primary underline">
            interactive demo
          </Link>
          .
        </CardContent>
      </Card>
    );
  }
  return <TasksLive />;
}
