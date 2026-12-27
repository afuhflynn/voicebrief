import {
  ArrowRight,
  AudioLines,
  CheckCircle2,
  FileAudio,
  Layers,
  Mic,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-primary text-primary-foreground">
              <AudioLines className="h-4 w-4" />
            </span>
            <span className="font-serif text-xl font-medium tracking-tight">
              VoiceBrief
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#workflow" className="hover:text-foreground">
              Workflow
            </a>
            <a href="#workspaces" className="hover:text-foreground">
              Workspaces
            </a>
            <Link href="/demo" className="hover:text-foreground">
              Live Demo
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="ghost" size="sm">
              <Link href="/sign-in">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/sign-up">
                Get started
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="editorial-grid pointer-events-none absolute inset-0 opacity-45" />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <Badge variant="amber">
                <span className="h-2 w-2 rounded-full bg-accent animate-recording-pulse" />
                Build Break Week 2 · Audio to Team Brief
              </Badge>

              <h1 className="font-serif text-4xl font-normal leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                Calm, grounded briefs from every team conversation.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Record live in your browser or upload meeting audio. VoiceBrief
                runs one durable pipeline to deliver speaker-diarized
                transcripts, auditable decisions, and assignable action items
                inside shared team workspaces.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button asChild size="lg">
                  <Link href="/demo">
                    <Sparkles className="h-4 w-4" />
                    Explore interactive demo
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/meetings/new">
                    <Mic className="h-4 w-4 text-accent" />
                    Open capture studio
                  </Link>
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                  Live MediaRecorder &amp; file upload
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                  Better Auth orgs, teams &amp; 2FA
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                  Realtime Convex status
                </span>
              </div>
            </div>

            {/* Editorial Brief Preview Card */}
            <div className="lg:col-span-6">
              <div className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                      Editorial Studio · Live Recording
                    </p>
                    <h2 className="mt-1 font-serif text-2xl font-normal tracking-tight">
                      Q1 Activation &amp; Launch Sync
                    </h2>
                  </div>
                  <Badge variant="success">Ready</Badge>
                </div>

                {/* Decorative calm waveform strip */}
                <div className="my-4 flex h-12 items-center gap-1 rounded-md border border-border/70 bg-background px-3">
                  {[
                    24, 48, 32, 70, 56, 86, 44, 62, 34, 78, 92, 52, 38, 66, 48,
                    82, 58, 30, 74, 46, 68, 90, 50, 36, 60, 42, 76, 52, 30, 44,
                    64, 28,
                  ].map((h, i) => (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: static visual preview bars
                      key={i}
                      className="flex-1 rounded-full"
                      style={{
                        height: `${h}%`,
                        backgroundColor:
                          i < 18 ? "var(--primary)" : "var(--border)",
                      }}
                    />
                  ))}
                  <span className="ml-2 shrink-0 font-mono text-[11px] text-muted-foreground">
                    18:44
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="rounded-md border border-border/80 bg-background/70 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                        Decision extracted
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        00:31 · Devon
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-medium">
                      Route live recordings and file uploads through one shared
                      Inngest pipeline.
                    </p>
                  </div>

                  <div className="rounded-md border border-border/80 bg-background/70 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-foreground dark:text-accent">
                        Action item
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        High · Fri
                      </span>
                    </div>
                    <p className="mt-1 text-sm">
                      Wire Better Auth session revocation &amp; team invitations
                      tab.
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground">
                    <span>3 speakers · 3 decisions · 4 tasks</span>
                    <Link
                      href="/demo"
                      className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                    >
                      Open full brief
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section id="workflow" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl space-y-2">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">
            One durable pipeline
          </p>
          <h2 className="font-serif text-3xl font-normal tracking-tight sm:text-4xl">
            From raw audio to reviewable team output.
          </h2>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            {
              icon: Mic,
              step: "01",
              title: "Capture or Upload",
              body: "Record directly in the browser with a live MediaRecorder waveform bar, or drop MP3, WAV, M4A, WebM, OGG, or FLAC files up to 100 MB straight into Convex Storage.",
            },
            {
              icon: Layers,
              step: "02",
              title: "Transcribe & Extract",
              body: "Inngest orchestrates one idempotent workflow: AssemblyAI returns speaker-labeled utterances, then Mastra extracts Zod-validated summaries, decisions, and tasks.",
            },
            {
              icon: FileAudio,
              step: "03",
              title: "Review Together",
              body: "Realtime Convex queries stream status changes to the whole workspace. Click any timestamp quote to jump straight into the transcript and assign follow-ups.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="flex flex-col rounded-lg border border-border bg-card p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary-surface text-primary">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-5 font-serif text-xl font-normal">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Workspaces & Better Auth */}
      <section
        id="workspaces"
        className="border-y border-border bg-card/60 py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-5">
              <p className="font-mono text-xs uppercase tracking-widest text-primary">
                Shared Team Workspaces
              </p>
              <h2 className="font-serif text-3xl font-normal tracking-tight sm:text-4xl">
                Built on Better Auth organizations, teams &amp; RBAC.
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Every Convex query and mutation verifies organization membership
                from your local Better Auth component schema — isolating
                recordings, transcripts, and action items cleanly per team.
              </p>
              <Button asChild variant="outline">
                <Link href="/sign-up">
                  Create your workspace
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              {[
                {
                  icon: Users,
                  title: "Organizations & Sub-Teams",
                  body: "Switch active organizations and sub-teams right from the sidebar while keeping session context synced with Convex.",
                },
                {
                  icon: ShieldCheck,
                  title: "Custom Access Control",
                  body: "Four typed roles — Owner, Admin, Member, and Viewer — govern uploads, edits, deletions, invites, and role changes.",
                },
                {
                  icon: CheckCircle2,
                  title: "Invitations Lifecycle",
                  body: "Invite collaborators with a role and optional sub-team, inspect pending invitations, accept, or revoke in one console.",
                },
                {
                  icon: Sparkles,
                  title: "2FA & Session Management",
                  body: "Protect workspaces with TOTP two-factor authentication, view active device sessions, and revoke stale tokens.",
                },
              ].map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="rounded-lg border border-border bg-background p-5"
                  >
                    <Icon className="h-4 w-4 text-primary" />
                    <h3 className="mt-3 text-sm font-semibold">{feat.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      {feat.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <AudioLines className="h-4 w-4 text-primary" />
            <span className="font-medium text-foreground">VoiceBrief</span>
            <span>·</span>
            <span>
              Next.js · Convex · Better Auth · Inngest · AssemblyAI · Mastra
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/demo" className="hover:text-foreground">
              Interactive Demo
            </Link>
            <Link href="/sign-in" className="hover:text-foreground">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
