import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Link2,
  Mic,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { VoiceBriefLogo } from "@/components/layout/app-sidebar";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      {/* Minimal top navigation */}
      <header className="border-b border-border bg-background/90 backdrop-blur-sm sticky top-0 z-30">
        <div className="mx-auto flex h-14 max-w-[1160px] items-center justify-between px-5">
          <Link href="/">
            <VoiceBriefLogo />
          </Link>
          <nav className="hidden sm:flex items-center gap-6 text-[13px] text-muted-foreground">
            <a href="#workflow" className="hover:text-foreground transition-colors">
              How it works
            </a>
            <a href="#architecture" className="hover:text-foreground transition-colors">
              Architecture
            </a>
            <Link href="/demo" className="hover:text-foreground transition-colors">
              Demo workspace
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <Button asChild variant="ghost" size="sm">
              <Link href="/sign-in">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/demo">Open workspace</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Editorial hero */}
      <section className="mx-auto max-w-[1160px] px-5 pt-20 pb-16 lg:pt-28 lg:pb-20">
        <div className="max-w-3xl">
          <Badge variant="outline" className="mb-5 font-mono text-[11px]">
            Open Source · Build Break Week 2
          </Badge>
          <h1 className="text-[clamp(2.25rem,5vw,3.75rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-foreground">
            Conversations become decisions, not forgotten transcripts.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-[17px]">
            VoiceBrief transcribes meetings with speaker diarization, extracts
            structured decisions and candidate tasks via Mastra, links every
            item back to its exact utterance, and waits for human approval.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link href="/demo">
                Explore live demo
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/meetings/new">Upload a recording</Link>
            </Button>
          </div>
        </div>

        {/* Crisp product preview strip — calm hairline wireframe, zero AI slop */}
        <div className="mt-14 overflow-hidden rounded-xl border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between border-b border-border bg-sidebar px-4 py-2.5">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="font-mono text-[11px] text-foreground">
                Q1 Developer Workshop Planning
              </span>
              <span>·</span>
              <span className="font-mono text-[11px] tabular-nums">04:44</span>
            </div>
            <Badge variant="success">
              <span className="size-1.5 rounded-full bg-success" />
              Ready · 100% grounded
            </Badge>
          </div>

          <div className="grid divide-y divide-border lg:grid-cols-12 lg:divide-x lg:divide-y-0">
            <div className="p-5 lg:col-span-7 space-y-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.07em] text-muted-foreground">
                Speaker-diarized transcript
              </p>
              <div className="space-y-3 text-[13px]">
                <div className="rounded-md border border-border bg-background p-3">
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-foreground">David Okafor</span>
                    <span className="font-mono text-muted-foreground tabular-nums">00:15 · utt_002</span>
                  </div>
                  <p className="text-muted-foreground leading-relaxed">
                    &ldquo;I can email Maya today to confirm her keynote slot and
                    ask for her slide deck outline by the first week of January.&rdquo;
                  </p>
                </div>
                <div className="rounded-md border border-primary/30 bg-info-surface p-3 shadow-[inset_2px_0_0_var(--primary)]">
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-foreground">Sarah Chen</span>
                    <span className="font-mono text-primary tabular-nums">00:52 · utt_005</span>
                  </div>
                  <p className="text-foreground/90 leading-relaxed">
                    &ldquo;Agreed. Let&apos;s lock the full technical rehearsal for
                    January 12 at 2 PM so everyone has a full buffer before attendees arrive.&rdquo;
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 lg:col-span-5 space-y-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.07em] text-muted-foreground">
                Extracted &amp; verified
              </p>
              <div className="space-y-3">
                <div className="rounded-md border border-border bg-background p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      Lock technical rehearsal for January 12
                    </span>
                    <Badge variant="success">Decision</Badge>
                  </div>
                  <div className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] text-primary">
                    <Link2 className="size-3" />
                    utt_005 · 00:52
                  </div>
                </div>
                <div className="rounded-md border border-border bg-background p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      Confirm auditorium venue with facilities
                    </span>
                    <Badge variant="warning">Needs approval</Badge>
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    Owner: <span className="italic">Unassigned</span> · Due:{" "}
                    <span className="italic">Not specified</span>
                  </p>
                  <div className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] text-primary">
                    <Link2 className="size-3" />
                    utt_006, utt_008
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three core principles */}
      <section id="workflow" className="border-t border-border">
        <div className="mx-auto max-w-[1160px] px-5 py-16">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            Core principles
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.025em]">
            Built for teams that act on evidence.
          </h2>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Link2,
                title: "Traceable intelligence",
                body: "Every decision and action item stores verified transcript utterance IDs. Invalid references are stripped before saving.",
              },
              {
                icon: ShieldCheck,
                title: "Human-controlled execution",
                body: "AI outputs always enter as suggestions. Nothing becomes a team commitment until a person approves, edits, or assigns it.",
              },
              {
                icon: GitBranch,
                title: "Zero invented ownership",
                body: "If nobody volunteers or gives a firm date, extraction returns null instead of hallucinating a name or deadline.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-lg border border-border bg-card p-5"
                >
                  <div className="mb-3 flex size-8 items-center justify-center rounded-md border border-border bg-secondary text-primary">
                    <Icon className="size-4" />
                  </div>
                  <h3 className="text-sm font-semibold tracking-[-0.015em]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                    {item.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Clean architecture matrix */}
      <section id="architecture" className="border-t border-border bg-sidebar/50">
        <div className="mx-auto max-w-[1160px] px-5 py-16">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                Engineering Architecture v2.0
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.025em]">
                Explicit boundaries, end-to-end type safety.
              </h2>
            </div>
            <Badge variant="outline" className="font-mono text-[11px] w-fit">
              MIT Licensed
            </Badge>
          </div>

          <div className="mt-8 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
            {[
              { name: "Convex", role: "Realtime state, file storage, server validators" },
              { name: "Better Auth", role: "Identity & JWT sessions via official Convex component" },
              { name: "Inngest", role: "Durable step retries, typed Zod events & idempotency" },
              { name: "AssemblyAI", role: "Speaker diarization & millisecond timestamps" },
              { name: "Mastra", role: "Structured multi-step extraction & Zod grounding" },
              { name: "Next.js 16", role: "App Router, React 19, typed Server Actions" },
              { name: "shadcn/ui", role: "Tailwind v4 OKLCH warm paper & obsidian tokens" },
              { name: "Sentry + Vitest", role: "Observability, strict types & automated CI checks" },
            ].map((item) => (
              <div key={item.name} className="bg-card p-4">
                <p className="text-sm font-semibold tracking-[-0.015em]">
                  {item.name}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {item.role}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-border pt-8 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <CheckCircle2 className="size-4 text-success" />
              <span>Try the full interactive workspace immediately—no sign-up needed.</span>
            </div>
            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href="/dashboard">Dashboard</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/demo">
                  <Mic className="size-3.5" />
                  Launch demo workspace
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
