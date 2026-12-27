"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Building2, Check, ChevronsUpDown, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { authClient, orgClient } from "@/lib/auth-client";
import { getInitials, slugify } from "@/lib/utils";

export function WorkspaceSwitcher() {
  const { data: organizations, refetch: refetchOrgs } =
    authClient.useListOrganizations();
  const { data: activeOrg, refetch: refetchActive } =
    authClient.useActiveOrganization();

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSelect(organizationId: string) {
    await orgClient.setActive({ organizationId });
    await refetchActive();
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmedName = name.trim();
    const resolvedSlug = slugify(slug || trimmedName);
    if (trimmedName.length < 2 || resolvedSlug.length < 2) {
      setError("Enter a workspace name of at least 2 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await orgClient.create({
        name: trimmedName,
        slug: resolvedSlug,
      });
      if (result.error) {
        setError(result.error.message ?? "Could not create workspace.");
        return;
      }
      if (result.data?.id) {
        await orgClient.setActive({ organizationId: result.data.id });
      }
      await Promise.all([refetchOrgs(), refetchActive()]);
      setName("");
      setSlug("");
      setCreateOpen(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create workspace.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            className="flex w-full items-center justify-between gap-2 rounded-md border border-sidebar-border bg-card px-2.5 py-2 text-left transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-primary-surface font-mono text-[11px] font-semibold text-primary">
                {activeOrg ? (
                  getInitials(activeOrg.name)
                ) : (
                  <Building2 className="h-3.5 w-3.5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-foreground">
                  {activeOrg?.name ?? "Select workspace"}
                </p>
                <p className="truncate font-mono text-[10px] text-muted-foreground">
                  {activeOrg?.slug ?? "no-active-org"}
                </p>
              </div>
            </div>
            <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          </button>
        </DropdownMenu.Trigger>

        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="start"
            sideOffset={6}
            className="z-50 w-60 rounded-md border border-border bg-popover p-1.5 text-popover-foreground shadow-md"
          >
            <div className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Team workspaces
            </div>
            {(organizations ?? []).length === 0 ? (
              <div className="px-2 py-2 text-xs text-muted-foreground">
                No workspaces yet.
              </div>
            ) : (
              (organizations ?? []).map((org) => {
                const isSelected = activeOrg?.id === org.id;
                return (
                  <DropdownMenu.Item
                    key={org.id}
                    onSelect={() => void handleSelect(org.id)}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-xs outline-none hover:bg-secondary focus:bg-secondary"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-sm bg-muted font-mono text-[10px] font-semibold">
                        {getInitials(org.name)}
                      </span>
                      <span className="truncate font-medium">{org.name}</span>
                    </div>
                    {isSelected ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-primary" />
                    ) : null}
                  </DropdownMenu.Item>
                );
              })
            )}

            <DropdownMenu.Separator className="my-1.5 h-px bg-border" />
            <DropdownMenu.Item
              onSelect={() => setCreateOpen(true)}
              className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-xs font-medium text-primary outline-none hover:bg-primary-surface focus:bg-primary-surface"
            >
              <Plus className="h-3.5 w-3.5" />
              Create workspace
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create team workspace</DialogTitle>
            <DialogDescription>
              Each workspace isolates meetings, transcripts, action items,
              sub-teams, and invitations via Better Auth organizations.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ws-name">Workspace name</Label>
              <Input
                id="ws-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slug) setSlug(slugify(e.target.value));
                }}
                placeholder="Product Studio"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ws-slug">URL slug</Label>
              <Input
                id="ws-slug"
                value={slug}
                onChange={(e) => setSlug(slugify(e.target.value))}
                placeholder="product-studio"
                className="font-mono text-xs"
                required
              />
            </div>
            {error ? (
              <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </p>
            ) : null}
            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Creating..." : "Create workspace"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
