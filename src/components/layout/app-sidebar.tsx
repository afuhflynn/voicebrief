"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AudioLines,
  CheckSquare,
  LayoutGrid,
  Mic,
  Plus,
  Sparkles,
  BookOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/meetings", label: "Meetings", icon: AudioLines },
  { href: "/tasks", label: "Action Items", icon: CheckSquare },
  { href: "/demo", label: "Demo Workspace", icon: BookOpen },
] as const;

export function VoiceBriefLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <rect x="2" y="6" width="1.8" height="4" rx="0.9" fill="currentColor" />
          <rect x="5.4" y="3" width="1.8" height="10" rx="0.9" fill="currentColor" />
          <rect x="8.8" y="4.8" width="1.8" height="6.4" rx="0.9" fill="currentColor" />
          <rect x="12.2" y="2" width="1.8" height="12" rx="0.9" fill="currentColor" opacity="0.65" />
        </svg>
      </span>
      <span className="text-sm font-semibold tracking-[-0.02em] text-foreground">
        VoiceBrief
      </span>
    </span>
  );
}

export function AppSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <aside className="flex h-full w-[248px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar">
      <div className="flex h-14 items-center justify-between border-b border-sidebar-border px-4">
        <Link href="/" onClick={onNavigate} className="outline-none">
          <VoiceBriefLogo />
        </Link>
        <span className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
          v2.0
        </span>
      </div>

      <div className="p-3">
        <Button asChild size="sm" className="w-full justify-start">
          <Link href="/meetings/new" onClick={onNavigate}>
            <Plus className="size-3.5" />
            New recording
          </Link>
        </Button>
      </div>

      <nav className="flex-1 space-y-0.5 px-2.5 py-1" aria-label="Primary navigation">
        <p className="px-2.5 pb-1.5 text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground/80">
          Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors",
                isActive
                  ? "bg-card text-foreground shadow-xs border border-border"
                  : "border border-transparent text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-foreground",
              )}
            >
              <Icon
                className={cn(
                  "size-4 shrink-0",
                  isActive ? "text-primary" : "text-muted-foreground",
                )}
              />
              {item.label}
            </Link>
          );
        })}

        <div className="pt-5">
          <p className="px-2.5 pb-1.5 text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground/80">
            Pipeline
          </p>
          <div className="space-y-1 px-2.5 py-1.5 text-xs text-muted-foreground">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Mic className="size-3" /> AssemblyAI
              </span>
              <span className="font-mono text-[10px]">diarize</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Sparkles className="size-3" /> Mastra
              </span>
              <span className="font-mono text-[10px]">zod</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Convex + Inngest</span>
              <span className="font-mono text-[10px]">durable</span>
            </div>
          </div>
        </div>
      </nav>

      <div className="border-t border-sidebar-border p-2.5 space-y-1">
        <ThemeToggle />
        <div className="flex items-center justify-between px-2 py-1 text-[11px] text-muted-foreground">
          <Link href="/sign-in" className="hover:text-foreground transition-colors">
            Sign in
          </Link>
          <span className="font-mono text-[10px]">MIT</span>
        </div>
      </div>
    </aside>
  );
}
