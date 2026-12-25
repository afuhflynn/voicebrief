"use client";

import * as React from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { Check, Link2, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  PriorityLabel,
  TaskStatusBadge,
} from "@/components/meetings/status-badge";
import type {
  ActionItemPriority,
  ActionItemStatus,
} from "@/lib/contracts/meeting";
import { formatShortDate } from "@/lib/utils";

export interface ActionItemRow {
  id: string;
  meetingTitle?: string;
  title: string;
  description: string;
  assigneeName: string | null;
  dueDate: string | null;
  originalDeadlineText: string | null;
  priority: ActionItemPriority;
  status: ActionItemStatus;
  evidenceUtteranceIds: string[];
}

export function ActionItemsTable({
  items,
  onStatusChange,
  onJumpToEvidence,
  showMeetingColumn = false,
}: {
  items: ActionItemRow[];
  onStatusChange?: (id: string, status: ActionItemStatus) => void;
  onJumpToEvidence?: (utteranceIds: string[]) => void;
  showMeetingColumn?: boolean;
}) {
  const [globalFilter, setGlobalFilter] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("all");

  const filteredData = React.useMemo(() => {
    if (statusFilter === "all") return items;
    return items.filter((item) => item.status === statusFilter);
  }, [items, statusFilter]);

  const columns = React.useMemo<ColumnDef<ActionItemRow>[]>(() => {
    const cols: ColumnDef<ActionItemRow>[] = [
      {
        accessorKey: "title",
        header: "Action item",
        cell: ({ row }) => (
          <div className="min-w-[220px] max-w-[360px]">
            <p className="font-medium text-foreground leading-snug">
              {row.original.title}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
              {row.original.description}
            </p>
            {showMeetingColumn && row.original.meetingTitle && (
              <p className="mt-1 font-mono text-[10px] text-muted-foreground/80">
                {row.original.meetingTitle}
              </p>
            )}
          </div>
        ),
      },
      {
        accessorKey: "assigneeName",
        header: "Owner",
        cell: ({ row }) =>
          row.original.assigneeName ? (
            <span className="text-xs font-medium text-foreground whitespace-nowrap">
              {row.original.assigneeName}
            </span>
          ) : (
            <span className="text-xs italic text-muted-foreground whitespace-nowrap">
              Unassigned
            </span>
          ),
      },
      {
        accessorKey: "dueDate",
        header: "Due date",
        cell: ({ row }) =>
          row.original.dueDate ? (
            <div className="whitespace-nowrap">
              <span className="font-mono text-xs tabular-nums text-foreground">
                {formatShortDate(row.original.dueDate)}
              </span>
              {row.original.originalDeadlineText && (
                <p className="text-[10px] text-muted-foreground">
                  &ldquo;{row.original.originalDeadlineText}&rdquo;
                </p>
              )}
            </div>
          ) : (
            <span className="text-xs italic text-muted-foreground whitespace-nowrap">
              Not specified
            </span>
          ),
      },
      {
        accessorKey: "priority",
        header: "Priority",
        cell: ({ row }) => <PriorityLabel priority={row.original.priority} />,
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <TaskStatusBadge status={row.original.status} />,
      },
      {
        id: "evidence",
        header: "Evidence",
        cell: ({ row }) =>
          onJumpToEvidence ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              className="font-mono text-[11px] text-primary hover:text-primary hover:bg-info-surface"
              onClick={() =>
                onJumpToEvidence(row.original.evidenceUtteranceIds)
              }
            >
              <Link2 className="size-3" />
              {row.original.evidenceUtteranceIds[0]}
              {row.original.evidenceUtteranceIds.length > 1 &&
                ` +${row.original.evidenceUtteranceIds.length - 1}`}
            </Button>
          ) : (
            <span className="font-mono text-[11px] text-muted-foreground">
              {row.original.evidenceUtteranceIds.join(", ")}
            </span>
          ),
      },
    ];

    if (onStatusChange) {
      cols.push({
        id: "actions",
        header: "Review",
        cell: ({ row }) => {
          const { id, status } = row.original;
          if (status === "suggested") {
            return (
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  className="text-success border-success/30 hover:bg-success-surface"
                  onClick={() => onStatusChange(id, "approved")}
                >
                  <Check className="size-3" />
                  Approve
                </Button>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  className="size-7 text-muted-foreground hover:text-destructive"
                  onClick={() => onStatusChange(id, "rejected")}
                  aria-label="Reject task"
                >
                  <X className="size-3.5" />
                </Button>
              </div>
            );
          }

          if (status === "approved" || status === "in_progress") {
            return (
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => onStatusChange(id, "completed")}
              >
                Mark done
              </Button>
            );
          }

          return (
            <Button
              type="button"
              size="xs"
              variant="ghost"
              className="text-muted-foreground"
              onClick={() => onStatusChange(id, "suggested")}
            >
              Reopen
            </Button>
          );
        },
      });
    }

    return cols;
  }, [onJumpToEvidence, onStatusChange, showMeetingColumn]);

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  const filters: Array<{ value: string; label: string }> = [
    { value: "all", label: "All" },
    { value: "suggested", label: "Needs approval" },
    { value: "approved", label: "Approved" },
    { value: "in_progress", label: "In progress" },
    { value: "completed", label: "Completed" },
  ];

  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="flex flex-col gap-3 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1">
          {filters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setStatusFilter(filter.value)}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                statusFilter === filter.value
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-56">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Filter tasks…"
            className="h-8 pl-8 text-xs"
          />
        </div>
      </div>

      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id} className="hover:bg-transparent">
              {group.headers.map((header) => (
                <TableHead key={header.id}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="py-10 text-center text-xs text-muted-foreground"
              >
                No action items match the current filter.
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
