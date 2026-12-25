"use client";

import * as React from "react";
import { Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { AppSidebar, VoiceBriefLogo } from "@/components/layout/app-sidebar";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <div className="flex min-h-dvh w-full bg-background text-foreground">
      {/* Desktop sidebar */}
      <div className="hidden lg:sticky lg:top-0 lg:block lg:h-dvh">
        <AppSidebar />
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full">
            <AppSidebar onNavigate={() => setMobileOpen(false)} />
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setMobileOpen(false)}
              className="ml-2 mt-2 bg-card text-foreground border border-border"
              aria-label="Close navigation"
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-border bg-background/90 px-4 backdrop-blur-sm lg:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="size-4" />
            </Button>
            <div className="lg:hidden">
              <Link href="/">
                <VoiceBriefLogo />
              </Link>
            </div>
            <Link
              href="/meetings"
              className="hidden sm:inline-flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground hover:bg-secondary/60"
            >
              <Search className="size-3.5" />
              <span>Search meetings or tasks…</span>
              <kbd className="ml-3 rounded border border-border bg-secondary px-1 py-0.5 font-mono text-[10px]">
                /
              </kbd>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <Button asChild variant="outline" size="sm">
              <Link href="/meetings/new">Upload audio</Link>
            </Button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-7">
          <div className="mx-auto w-full max-w-[1280px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
